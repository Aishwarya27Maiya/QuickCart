/*
  Demo mode: try Quick Cart with a sample store, grocery list, saved aisles
  and to-dos, without searching or typing anything first.

  Open the app with ?demo (…/QuickCart/?demo) or press "Try the demo".
  The demo keeps its data in sessionStorage (this browser tab only), so your
  own list saved in localStorage is never read or changed. Closing the tab
  throws the demo away; "Reset demo" starts it again.
*/

const DEMO_FLAG_KEY = 'quick-cart.demo'
export const DEMO_STORAGE_KEY = 'quick-cart.demo-state.v1'

function startDemo() {
  try {
    const url = new URL(window.location.href)
    if (url.searchParams.has('demo')) {
      window.sessionStorage.setItem(DEMO_FLAG_KEY, '1')
      url.searchParams.delete('demo')
      window.history.replaceState(null, '', url)
    }
    return window.sessionStorage.getItem(DEMO_FLAG_KEY) === '1'
  } catch {
    return false
  }
}

/** True while this tab shows the demo. Worked out once, when the app loads. */
export const isDemo = typeof window !== 'undefined' && startDemo()

/** Where the app keeps its data: the demo's own copy, or your real list */
export function appStorage() {
  return isDemo ? window.sessionStorage : window.localStorage
}

/** The address that opens the demo */
export function demoUrl() {
  const url = new URL(window.location.href)
  url.search = '?demo'
  url.hash = ''
  return url.toString()
}

export function resetDemo() {
  window.sessionStorage.removeItem(DEMO_STORAGE_KEY)
  window.location.reload()
}

export function exitDemo() {
  window.sessionStorage.removeItem(DEMO_STORAGE_KEY)
  window.sessionStorage.removeItem(DEMO_FLAG_KEY)
  window.location.reload()
}

// Sample Walmart stores (public store addresses) near ZIP 94040, nearest first
export const demoStores = [
  {
    id: 'demo-store-mountain-view',
    name: 'Walmart Supercenter',
    address: '600 Showers Dr, Mountain View, CA 94040',
    postalCode: '94040',
    latitude: 37.4019,
    longitude: -122.1094,
    distance: 1.2,
  },
  {
    id: 'demo-store-san-jose-brokaw',
    name: 'Walmart Supercenter',
    address: '1095 E Brokaw Rd, San Jose, CA 95131',
    postalCode: '95131',
    latitude: 37.3815,
    longitude: -121.8957,
    distance: 13.1,
  },
  {
    id: 'demo-store-san-jose-story',
    name: 'Walmart Supercenter',
    address: '777 Story Rd, San Jose, CA 95122',
    postalCode: '95122',
    latitude: 37.3297,
    longitude: -121.8566,
    distance: 14.8,
  },
]

const groceries = [
  ['Bananas', true, 'A1', 'Produce', '1'],
  ['Baby spinach', true, 'A3', 'Produce', '2'],
  ['Greek yogurt', true, 'B14', 'Dairy', '3'],
  ['Large eggs, 12 ct', true, 'B16', 'Dairy', '2'],
  ['Whole wheat bread', true, 'C7', 'Bakery', '4'],
  ['Basmati rice', true, 'F21', 'International foods', '1'],
  ['Peanut butter', false, 'F18', 'Pantry', '3'],
  ['Coffee beans', false, 'G4', 'Coffee & tea', '5'],
  ['Paper towels', false, 'K32', 'Household', '2'],
  ['Laundry detergent', false, 'K29', 'Laundry', '1'],
]

/** A full Quick Cart state, in the shape App.jsx saves */
export function buildDemoState(now = new Date()) {
  const store = demoStores[0]
  const searchId = 'demo-search'
  const items = groceries.map(([name, selected], id) => ({ id, name, selected }))
  // Aisles are already saved for the items ticked for this trip
  const aisleDetails = groceries.flatMap(
    ([itemName, selected, aisle, section, shelf], itemId) =>
      selected
        ? [
            {
              itemId,
              itemName,
              aisle,
              section,
              shelf,
              storeId: store.id,
              storeName: store.name,
              storeAddress: store.address,
              searchId,
              productUrl: `https://www.walmart.com/search?q=${encodeURIComponent(itemName)}`,
              updatedAt: new Date(
                now.getTime() - itemId * 3_600_000,
              ).toISOString(),
            },
          ]
        : [],
  )

  return {
    selectedStore: store,
    items,
    aisleDetails,
    aisleViewScope: {
      searchId,
      storeId: store.id,
      itemNames: aisleDetails.map((detail) => detail.itemName),
    },
    todoItems: [
      { id: 0, name: 'Return the extra charging cable' },
      { id: 1, name: 'Pick up the photo prints' },
      { id: 2, name: 'Check the price of a new air filter' },
      { id: 3, name: 'Grab a birthday card for Sam' },
    ],
  }
}
