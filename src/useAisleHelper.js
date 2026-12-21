import { useEffect, useRef, useState } from 'react'

/*
  Talks to the Quick Cart userscript (the "aisle helper") that runs on
  Walmart product pages. Used by the grocery list: searchItem(item) opens
  Walmart for that item, and found aisles come back through
  onAisleDetailsFound. Moved here from the old "Your shopping guide" card.
*/

const USERSCRIPT_CHANNEL = 'cartpath-browser-v3'
const AISLE_PATTERN = /^[A-Z]{1,3}-?\d{1,3}[A-Z]?$/

// Saved product pages from earlier searches look like https://www.walmart.com/ip/...
const PRODUCT_URL_PATTERN = /^https:\/\/www\.walmart\.com\/ip\/[\w\-/]+$/

function walmartHandoffUrl(searchTerm, requestId, productUrl) {
  const handoffUrl = new URL(
    `${import.meta.env.BASE_URL}open-walmart.html`,
    window.location.href,
  )
  handoffUrl.searchParams.set('q', searchTerm)
  if (requestId) handoffUrl.searchParams.set('requestId', requestId)
  // Go straight to the product page when we already know it (skips Walmart's search)
  if (productUrl) handoffUrl.searchParams.set('p', new URL(productUrl).pathname)
  return handoffUrl.toString()
}

function createRequestId() {
  if (!globalThis.crypto?.randomUUID) {
    throw new Error('This browser does not support secure aisle-search requests.')
  }
  return globalThis.crypto.randomUUID()
}

export default function useAisleHelper({
  store,
  items,
  onAisleDetailsFound,
  onManualAisleDetails,
  onSearchStarted,
}) {
  const [helperReady, setHelperReady] = useState(false)
  const [helperMessage, setHelperMessage] = useState('')
  // true once we have stopped waiting and the userscript never answered
  const [helperMissing, setHelperMissing] = useState(false)
  const activeRequestId = useRef(null)
  const activeItems = useRef([])
  const manualQueueAcceptAfter = useRef(null)
  const activeStoreId = useRef(null)
  const currentStoreId = useRef(store?.id)
  const currentItems = useRef(items)

  useEffect(() => {
    currentStoreId.current = store?.id
    currentItems.current = items
  }, [items, store?.id])

  useEffect(() => {
    manualQueueAcceptAfter.current ??= Date.now()
    const pingId = createRequestId()
    let attempts = 0
    let retryTimer

    function handleUserscriptMessage(event) {
      if (
        event.origin !== window.location.origin ||
        event.data?.channel !== USERSCRIPT_CHANNEL
      ) {
        return
      }

      if (event.data.type === 'manual_entries') {
        const entries = Array.isArray(event.data.entries)
          ? event.data.entries
          : []
        const freshEntries = entries.filter(
          (entry) =>
            Number.isFinite(entry?.createdAt) &&
            entry.createdAt >= manualQueueAcceptAfter.current,
        )
        if (!store?.id && freshEntries.length) {
          setHelperMessage(
            'Aisle notes are waiting. Choose a Walmart store, then they will save automatically.',
          )
          return
        }
        if (entries.length && !freshEntries.length) {
          setHelperMessage(
            'Ignored old queued aisle notes from before this Quick Cart session. Add them again with the updated aisle helper.',
          )
        }

        const seenIds = new Set()
        const validRecordIds = []
        const validEntries = freshEntries
          .filter((entry) => {
            if (
              typeof entry?.id !== 'string' ||
              seenIds.has(entry.id) ||
              typeof entry.item !== 'string' ||
              !entry.item.trim() ||
              entry.item.length > 120 ||
              typeof entry.aisle !== 'string' ||
              !AISLE_PATTERN.test(entry.aisle.replace(/\s/g, '').toUpperCase())
            ) {
              return false
            }
            seenIds.add(entry.id)
            validRecordIds.push(entry.id)
            return true
          })
          .map((entry) => ({
            itemName: entry.item.trim(),
            aisle: entry.aisle.replace(/\s/g, '').toUpperCase(),
            section:
              typeof entry.section === 'string' && entry.section.length <= 60
                ? entry.section.trim()
                : '',
            shelf:
              typeof entry.shelf === 'string' && entry.shelf.length <= 40
                ? entry.shelf.trim()
                : '',
          }))

        let saved = false
        if (validEntries.length) {
          saved = onManualAisleDetails(validEntries)
        }
        if (saved) {
          setHelperMessage(
            `Added or updated ${validEntries.length} grocery ${
              validEntries.length === 1 ? 'item' : 'items'
            } and saved their aisle ${
              validEntries.length === 1 ? 'note' : 'notes'
            }. Check the Store & list and Saved aisles tabs.`,
          )
        } else if (freshEntries.length) {
          setHelperMessage(
            'No valid aisle details found in the helper list. Check that each item has an aisle.',
          )
        }
        if (saved) {
          window.postMessage(
            {
              channel: USERSCRIPT_CHANNEL,
              type: 'manual_ack',
              recordIds: validRecordIds,
            },
            window.location.origin,
          )
        }
        return
      }

      if (event.data.type === 'ready' && event.data.requestId === pingId) {
        setHelperReady(true)
        setHelperMissing(false)
        setHelperMessage('')
        window.clearInterval(retryTimer)
        return
      }

      const report = event.data.report
      if (
        event.data.type !== 'report' ||
        !report ||
        report.requestId !== activeRequestId.current
      ) {
        return
      }

      setHelperMessage(report.message || 'Walmart aisle search updated.')

      if (report.status === 'done') {
        const foundResults = Array.isArray(report.results)
          ? report.results.filter((result) => result.reason === 'found')
          : []
        const requestedIds = new Set(activeItems.current.map((item) => item.id))
        const currentItemsById = new Map(
          currentItems.current.map((item) => [item.id, item]),
        )
        let validDetails = []
        if (activeStoreId.current === currentStoreId.current) {
          validDetails = (Array.isArray(report.results) ? report.results : [])
            .filter((result) => {
              const currentItem = currentItemsById.get(result.item_id)
              const requestedItem = activeItems.current.find(
                (item) => item.id === result.item_id,
              )
              return (
                requestedIds.has(result.item_id) &&
                currentItem?.selected &&
                currentItem?.name === requestedItem?.name &&
                result.reason === 'found' &&
                typeof result.aisle === 'string' &&
                AISLE_PATTERN.test(
                  result.aisle.replace(/\s/g, '').toUpperCase(),
                )
              )
            })
            .map((result) => {
              const requestedItem = activeItems.current.find(
                (item) => item.id === result.item_id,
              )
              return {
                storeId: activeStoreId.current,
                storeName: store?.name || '',
                storeAddress: store?.address || '',
                itemId: result.item_id,
                itemName: requestedItem.name,
                searchId: report.requestId,
                aisle: result.aisle.replace(/\s/g, '').toUpperCase(),
                section:
                  typeof result.section === 'string' &&
                  result.section.length <= 60
                    ? result.section
                    : '',
                shelf:
                  typeof result.shelf === 'string' && result.shelf.length <= 40
                    ? result.shelf
                    : '',
                productUrl:
                  typeof result.product_url === 'string' &&
                  result.product_url.startsWith('https://www.walmart.com/ip/')
                    ? result.product_url
                    : '',
                updatedAt: new Date().toISOString(),
              }
            })
        }

        onAisleDetailsFound(validDetails)
        let completionMessage =
          'Search finished. Walmart did not display a readable aisle for these items.'
        if (activeStoreId.current !== currentStoreId.current) {
          completionMessage =
            'The selected store changed during this search. Results were not saved.'
        } else if (foundResults.length > validDetails.length) {
          completionMessage =
            'The list changed during this search. Matching aisle details were saved; changed or removed items were skipped.'
        } else if (validDetails.length) {
          completionMessage = `Saved aisle details for ${validDetails.length} ${
            validDetails.length === 1 ? 'item' : 'items'
          }.`
        }
        setHelperMessage(completionMessage)
        window.postMessage(
          {
            channel: USERSCRIPT_CHANNEL,
            type: 'ack',
            requestId: report.requestId,
          },
          window.location.origin,
        )
        activeRequestId.current = null
        activeStoreId.current = null
      } else if (report.status === 'error') {
        window.postMessage(
          {
            channel: USERSCRIPT_CHANNEL,
            type: 'ack',
            requestId: report.requestId,
          },
          window.location.origin,
        )
        activeRequestId.current = null
        activeStoreId.current = null
      }
    }

    window.addEventListener('message', handleUserscriptMessage)

    function pingForHelper() {
      attempts += 1
      window.postMessage(
        { channel: USERSCRIPT_CHANNEL, type: 'ping', requestId: pingId },
        window.location.origin,
      )
      if (attempts >= 10) {
        window.clearInterval(retryTimer)
        setHelperMissing(true)
      }
    }

    pingForHelper()
    retryTimer = window.setInterval(pingForHelper, 1_000)
    window.postMessage(
      { channel: USERSCRIPT_CHANNEL, type: 'manual_pull' },
      window.location.origin,
    )

    return () => {
      window.clearInterval(retryTimer)
      window.removeEventListener('message', handleUserscriptMessage)
      if (activeRequestId.current) {
        window.postMessage(
          {
            channel: USERSCRIPT_CHANNEL,
            type: 'cancel',
            requestId: activeRequestId.current,
          },
          window.location.origin,
        )
        activeRequestId.current = null
        activeStoreId.current = null
      }
    }
  }, [
    onAisleDetailsFound,
    onManualAisleDetails,
    store?.address,
    store?.id,
    store?.name,
  ])

  function searchItem(item, savedProductUrl = '') {
    if (!store || !item) return
    const productUrl = PRODUCT_URL_PATTERN.test(savedProductUrl)
      ? savedProductUrl
      : ''
    try {
      const searchTerm = `"${item.name.replaceAll('"', '')}"`
      if (!helperReady) {
        const walmartTab = window.open(
          walmartHandoffUrl(searchTerm, '', productUrl),
          '_blank',
        )
        if (walmartTab) walmartTab.opener = null
        setHelperMessage(
          'Opened Walmart search. The aisle helper is not installed, so the aisle will not come back here. Install it below to get aisles automatically.',
        )
        return
      }

      const requestId = createRequestId()
      const searchItems = [{ id: item.id, name: item.name, productUrl }]
      const walmartUrl = walmartHandoffUrl(searchTerm, requestId, productUrl)
      window.open(walmartUrl, '_blank')

      onSearchStarted({
        searchId: requestId,
        storeId: store.id,
        itemNames: searchItems.map((item) => item.name),
      })

      activeRequestId.current = requestId
      activeItems.current = searchItems
      activeStoreId.current = store.id
      setHelperMessage(
        'Opened Walmart. The first time for this store, confirm it in the Walmart tab; after that the search runs on its own and the aisle comes back here.',
      )
      window.postMessage(
        {
          channel: USERSCRIPT_CHANNEL,
          type: 'start',
          job: {
            requestId,
            store: {
              id: store.id,
              name: store.name,
              address: store.address,
            },
            items: searchItems,
          },
        },
        window.location.origin,
      )
    } catch (error) {
      setHelperMessage(
        error instanceof Error
          ? error.message
          : 'Could not start the Walmart aisle search.',
      )
    }
  }

  return { helperReady, helperMissing, helperMessage, searchItem }
}
