import { useState } from 'react'
import useAisleHelper from '../useAisleHelper'

// The userscript that reads aisles on Walmart (see public/ and the README)
const HELPER_URL =
  'https://aishwarya27maiya.github.io/QuickCart/aisle-finder-helper.user.js'

function GroceryList({
  store,
  items,
  aisleDetails = [],
  onAddItem,
  onToggleItem,
  onDeleteItem,
  onUpdateItem,
  onAisleDetailsFound,
  onManualAisleDetails,
  onSearchStarted,
}) {
  const [itemName, setItemName] = useState('')
  const [editingItemId, setEditingItemId] = useState(null)
  const [editingName, setEditingName] = useState('')
  const selectedCount = items.filter((item) => item.selected).length
  // Aisle search (was the "Your shopping guide" card)
  const { helperReady, helperMissing, helperMessage, searchItem } =
    useAisleHelper({
    store,
    items,
    onAisleDetailsFound,
    onManualAisleDetails,
    onSearchStarted,
  })

  // Walmart product pages saved by earlier searches (any store), by item name.
  // The helper can open these directly instead of searching again.
  const productUrlByName = new Map(
    aisleDetails
      .filter((detail) => detail.productUrl?.startsWith('https://www.walmart.com/ip/'))
      .map((detail) => [detail.itemName.trim().toLowerCase(), detail.productUrl]),
  )

  // Saved aisles for this store, looked up by item name (matched by item name)
  const aisleByName = new Map(
    aisleDetails
      .filter((detail) => detail.storeId === store?.id && detail.aisle.trim())
      .map((detail) => [detail.itemName.trim().toLowerCase(), detail.aisle]),
  )

  function handleSubmit(event) {
    event.preventDefault()
    const name = itemName.trim()
    if (!name) return

    onAddItem(name)
    setItemName('')
  }

  function handleEditStart(item) {
    setEditingItemId(item.id)
    setEditingName(item.name)
  }

  function handleEditCancel() {
    setEditingItemId(null)
    setEditingName('')
  }

  function handleEditSubmit(event, itemId) {
    event.preventDefault()
    const name = editingName.trim()
    if (!name) return

    onUpdateItem(itemId, name)
    handleEditCancel()
  }

  return (
    <section
      className={`grocery-list${store ? '' : ' grocery-list-locked'}`}
      aria-labelledby="grocery-list-title"
      aria-describedby={!store ? 'grocery-list-lock-note' : undefined}
    >
      <div className="grocery-heading">
        <span className="grocery-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path
              d="M5 7.5h14M5 12h14M5 16.5h8"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
            <path
              d="M3.5 5.5h17v13h-17z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <div className="grocery-title-group">
          <p className="card-kicker">YOUR SHOPPING LIST</p>
          <h2 id="grocery-list-title">My grocery list</h2>
        </div>
        <span className="item-count">
          {items.length} {items.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      <p className="grocery-description">
        Add what you need, tick the items to look up, then press the search icon to find each aisle.
      </p>

      {store ? (
        <>
          <form className="grocery-form" onSubmit={handleSubmit}>
            <label className="sr-only" htmlFor="grocery-item">
              Grocery item
            </label>
            <input
              id="grocery-item"
              type="text"
              autoComplete="off"
              maxLength={80}
              placeholder="Enter a grocery item…"
              value={itemName}
              onChange={(event) => setItemName(event.target.value)}
            />
            <button type="submit" disabled={!itemName.trim()}>
              <span aria-hidden="true">+</span>
              Add item
            </button>
          </form>

          <div className="grocery-list-caption">
            <span>SELECT ITEM</span>
            <span>FIND AISLE, EDIT OR REMOVE</span>
          </div>

          {items.length ? (
            <ul className="grocery-items">
              {items.map((item) => (
                <li
                  className={`grocery-item${item.selected ? ' grocery-item-selected' : ''}`}
                  key={item.id}
                >
                  <div className="grocery-item-main">
                    <label className="include-checkbox">
                      <input
                        type="checkbox"
                        checked={item.selected}
                        onChange={() => onToggleItem(item.id)}
                        aria-label={`Include ${item.name} in aisle search`}
                      />
                      <span className="checkbox-visual" aria-hidden="true" />
                    </label>
                    {editingItemId === item.id ? (
                      <form
                        className="grocery-edit-form"
                        onSubmit={(event) => handleEditSubmit(event, item.id)}
                      >
                        <label className="sr-only" htmlFor={`edit-item-${item.id}`}>
                          Edit {item.name}
                        </label>
                        <input
                          id={`edit-item-${item.id}`}
                          type="text"
                          maxLength={80}
                          value={editingName}
                          onChange={(event) => setEditingName(event.target.value)}
                          autoFocus
                        />
                        <button
                          className="edit-save"
                          type="submit"
                          disabled={!editingName.trim()}
                        >
                          Save
                        </button>
                        <button
                          className="edit-cancel"
                          type="button"
                          onClick={handleEditCancel}
                        >
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <span className="grocery-item-name">
                        <span>{item.name}</span>
                        {/* Aisle on its own line, for every item */}
                        {aisleByName.has(item.name.trim().toLowerCase()) ? (
                          <span className="grocery-aisle-tag">
                            Aisle {aisleByName.get(item.name.trim().toLowerCase())}
                          </span>
                        ) : (
                          <span className="grocery-aisle-missing">No aisle yet</span>
                        )}
                      </span>
                    )}
                  </div>
                  {editingItemId !== item.id && (
                    <div className="grocery-item-actions grocery-item-buttons">
                      {item.selected && (
                        <button
                          className="icon-button search-item"
                          type="button"
                          onClick={() =>
                            searchItem(
                              item,
                              productUrlByName.get(item.name.trim().toLowerCase()),
                            )
                          }
                          aria-label={`Find the aisle for ${item.name} on Walmart`}
                          title="Find aisle"
                        >
                          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                            <path
                              d="m13.5 13.5 4 4m-2.2-9a6.8 6.8 0 1 1-13.6 0 6.8 6.8 0 0 1 13.6 0Z"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      )}
                      <button
                        className="icon-button edit-item"
                        type="button"
                        onClick={() => handleEditStart(item)}
                        aria-label={`Edit ${item.name}`}
                        title="Edit"
                      >
                        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                          <path
                            d="M12.6 4.4 15.6 7.4M4.5 15.5l.6-3.2 8.6-8.6a1.4 1.4 0 0 1 2 0l1 1a1.4 1.4 0 0 1 0 2l-8.6 8.6-3.6.2Z"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                      <button
                        className="icon-button delete-item"
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        aria-label={`Delete ${item.name}`}
                        title="Delete"
                      >
                        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                          <path
                            d="M4.5 6h11m-9.5 0 .6 9.2c.05.8.7 1.4 1.5 1.4h3.8c.8 0 1.45-.6 1.5-1.4L14 6m-6.5 0V4.7c0-.4.3-.7.7-.7h3.6c.4 0 .7.3.7.7V6m-4 2.5v5m2.9-5v5"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="grocery-empty">
              Your list is ready when you are. Add your first item above.
            </p>
          )}

          <div className="grocery-selection-note" aria-live="polite">
            <span className="selection-dot" />
            {selectedCount
              ? `${selectedCount} ${
                  selectedCount === 1 ? 'item' : 'items'
                } selected for aisle search`
              : 'Tick the items you want to find in the aisles'}
          </div>

          {/* Aisle helper: is it installed? */}
          <div className="aisle-helper-status" role="status">
            <span
              className={`helper-pill${
                helperReady
                  ? ' helper-pill-on'
                  : helperMissing
                    ? ' helper-pill-off'
                    : ''
              }`}
            >
              <span className="helper-status-dot" aria-hidden="true" />
              Aisle helper:{' '}
              {helperReady
                ? 'connected'
                : helperMissing
                  ? 'not installed'
                  : 'checking…'}
            </span>
            {helperMessage && <span>{helperMessage}</span>}
            {helperReady && !helperMessage && (
              <span>Press the search icon on a ticked item to bring its aisle back here.</span>
            )}
          </div>

          {helperMissing && (
            <div className="helper-install">
              <p className="helper-install-title">Get aisle numbers automatically</p>
              <p>
                Without the helper, the search icon only opens Walmart. With
                the free helper installed, it reads the aisle on Walmart and
                sends it back to this list for you.
              </p>
              <a
                className="helper-install-button"
                href={HELPER_URL}
                target="_blank"
                rel="noreferrer"
              >
                Install the aisle helper
              </a>
              <details className="helper-install-steps">
                <summary>How to install (about 2 minutes)</summary>
                <ol>
                  <li>
                    Add a userscript manager to your browser:
                    <ul>
                      <li>
                        <strong>Computer:</strong> Tampermonkey or
                        Violentmonkey (Chrome, Edge, Firefox).
                      </li>
                      <li>
                        <strong>iPhone:</strong> the free Userscripts app for
                        Safari. Turn it on for Walmart and Quick Cart in
                        Safari’s extension settings.
                      </li>
                      <li>
                        <strong>Android:</strong> Violentmonkey, in a browser
                        that supports extensions.
                      </li>
                    </ul>
                  </li>
                  <li>Press <strong>Install the aisle helper</strong> above, then Install.</li>
                  <li>Come back and refresh this page. The status turns green.</li>
                </ol>
              </details>
            </div>
          )}
        </>
      ) : (
        <div className="grocery-lock-note" id="grocery-list-lock-note">
          <span className="lock-symbol" aria-hidden="true">
            <svg viewBox="0 0 20 20" fill="none">
              <rect
                x="4.5"
                y="8.5"
                width="11"
                height="8"
                rx="1.5"
                stroke="currentColor"
                strokeWidth="1.4"
              />
              <path
                d="M7 8.5V6a3 3 0 0 1 6 0v2.5"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          </span>
          Find your nearest Walmart above to start your list.
        </div>
      )}
    </section>
  )
}

export default GroceryList
