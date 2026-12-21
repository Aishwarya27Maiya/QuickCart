# Quick Cart

Quick Cart is a shopping companion for Walmart runs. Find a nearby Walmart,
build a grocery list, find the aisle for each item, and keep a separate to-do
list. It is built with React and Vite, and everything is saved in your browser.

- **Live app:** https://aishwarya27maiya.github.io/QuickCart/
- **Demo with sample data (no setup):** https://aishwarya27maiya.github.io/QuickCart/?demo

## Features

- Find the nearest Walmart stores by ZIP code or your current location
  (store data from OpenStreetMap).
- A grocery list where each item shows its aisle, such as **Aisle B14**.
- A search button on each item that opens Walmart to look up its aisle.
- An optional browser helper (userscript) that reads the aisle from Walmart and
  sends it back to Quick Cart.
- **Saved aisles:** every aisle note, grouped by store, with edit and remove.
- **To-do list:** reminders that are separate from the grocery list.
- **Demo mode:** try the app with sample data without touching your own list.

## How to use Quick Cart

The app has three tabs: **Store & list**, **Saved aisles** and **To-do list**.

### 1. Find your Walmart (Store & list tab)

1. Press **Use my current location**, or type a 5-digit ZIP code and press
   **Find store**.
2. Quick Cart shows up to five nearby Walmart stores, nearest first. The
   nearest one is selected for you. Pick another one from the list to use it
   instead.
3. The selected store card has a **Get directions** link (Google Maps) and an
   **Open Walmart store finder** link. It also shows the store's ZIP code, so
   you can pick the same store on Walmart's website.

Location search needs your permission and a secure page (HTTPS, or
`localhost` while developing). If it is blocked, allow location access for
the site in your browser and turn on Location Services for the browser in
your device's privacy settings. ZIP search always works.

### 2. Build your grocery list

The list unlocks once a store is selected.

1. Type an item and press **Add item**.
2. Tick the items you need.
3. Each item shows its aisle on the line under its name. If no aisle is saved
   for the selected store yet, it says **No aisle yet**.
4. Use the pencil button to rename an item and the bin button to delete it.

On a laptop, the store finder and the grocery list sit side by side. On
phones and tablets they stack in one column.

### 3. Find an item's aisle

Ticked items get a yellow search button next to the edit and delete buttons.

1. Press the search button on an item. Quick Cart opens a short "Opening
   Walmart" page, which then goes to Walmart's search for that item.
2. **Without the helper:** you just get Walmart's search results. You can
   look the aisle up yourself. Nothing is sent back to Quick Cart.
3. **With the helper installed** (see below): the first time you search at a
   store, the helper asks you to check that Walmart's selected store matches
   the one in Quick Cart, then press **This is my store — start**. It
   remembers that store, so later searches start on their own. When it finds
   the aisle, it sends it back, and the aisle shows under that item in your
   grocery list. The status line at the bottom of the list says what
   happened. If you pick a different store in Quick Cart, it asks once more.
   You only sign in if Walmart itself asks you to.
   If an item already has a saved Walmart product link from an earlier
   search, the helper opens that product page directly, which is faster.

Whether Walmart opens in a new tab, in the same tab or in the Walmart app
depends on your browser and device. If Android opens the Walmart app instead,
go to **Settings > Apps > Walmart > Open by default** and turn off **Open
supported links**. Labels vary between devices.

### 4. Saved aisles tab

- Every saved aisle note, grouped by store. The same item can have a
  different aisle at different Walmarts.
- The number on the tab counts the notes for the store selected now.
- Each note shows the aisle, plus section and shelf when known. It also has a
  **Product** link (when one was saved), **Edit** and **Remove**.
- A new result for the same item at the same store updates its note. It does
  not add a duplicate.
- Notes stay saved even if you later rename or delete the grocery item.

### 5. To-do list tab

Add, edit and delete reminders, for example "Return the charging cable". They
are kept separate from the grocery list.

### Demo mode

Open the app with `?demo` at the end of the address, or press **Try the
demo** in the header. You get a sample store, grocery list, saved aisles and
to-dos. Demo changes are kept in that browser tab only (`sessionStorage`), so
your real list is never read or changed. Use **Reset demo** to start the
sample again, or **Exit demo** to go back to your own list.

## Where your data is saved

Your grocery list, to-dos, saved aisles and selected store are saved in your
browser's `localStorage`. They stay on that device and browser, and do not
sync between your computer and phone. There is no account and no server
database.

## Optional Walmart aisle helper (userscript)

The helper is a userscript, `public/aisle-finder-helper.user.js` (version
4.8.2). It runs only on Walmart and on the Quick Cart pages it lists: the live
site, `localhost` and `127.0.0.1`. It does not read or send passwords,
cookies or account details. It is best effort: if Walmart changes its pages,
it may stop finding aisles.

### Install it

1. Install a userscript manager:
   - **Desktop:** Violentmonkey or Tampermonkey.
   - **Android:** Violentmonkey, in a browser that supports extensions.
     Standard Chrome for Android does not.
   - **iPhone:** the free **Userscripts** extension for Safari. Turn it on
     for both Walmart and Quick Cart in Safari's extension settings.
2. Open
   https://aishwarya27maiya.github.io/QuickCart/aisle-finder-helper.user.js
   and install it.
3. Open (or refresh) Quick Cart. Under the grocery list, the **Aisle
   helper** label turns green and says **connected**.

If the helper is not found, the label says **not installed** (in red), and a
**Get aisle numbers automatically** box appears under the list. It has an
**Install the aisle helper** button and short install steps.

### Update it

Your userscript manager checks for new versions on its own from time to time.
To update right away, open the install link above again and press **Update**
(or **Reinstall**). The version number is shown in your userscript manager.
Refresh Quick Cart afterwards.

### What you see during a search

When you press an item's search button with the helper connected, Walmart
opens with a **Find my Walmart aisles** panel in the bottom-right corner:

- **This is my store — start:** shown the first time for a store. Check that
  Walmart's selected store is the same one, then press it.
- **Searching 1 of 1: <item>:** the helper is working. It waits about four
  seconds on Walmart's search results so they are sorted for your store, then
  opens the best-matching product and reads its aisle.
- **Walmart needs your attention:** Walmart asked you to sign in or prove you
  are not a robot. Do that yourself, then press **Continue after signing in
  or verification**.
- **Finished — return to Quick Cart:** the search is over. Press **Return to
  Quick Cart**. The Walmart tab closes and you are back in the Quick Cart tab
  you started from.

Keep the Quick Cart tab you started from open until the search finishes: the
result goes back to that tab. "Finished" means the search ended, not that an
aisle was found. Check the status line under your grocery list:

- **Saved aisle details for 1 item:** the aisle now shows under the item.
- **Walmart did not display a readable aisle for these items:** Walmart's
  product page had no aisle for your store, for example because the product
  is sold online only. Search Walmart yourself and use the helper panel to
  add the aisle by hand (below), or try a more specific item name.

### Add aisles by hand from Walmart

On Walmart pages, the helper shows a small **Aisle Finder helper** panel:

- It fills in the aisle when it can read one from the page. Check it before
  adding.
- **Add to my list** sends the item and its aisle (plus section and shelf if
  filled in) to Quick Cart. Keep Quick Cart open with a store selected. The
  item is added to your grocery list if it is not there yet, and the aisle is
  saved for that store. Notes sent before a store is selected wait until you
  pick one.
- **Copy all** copies the helper's list as text. **Clear** empties it.
- **Return to Quick Cart** closes the Walmart tab and takes you back to the
  Quick Cart tab that opened it. If Walmart was not opened from Quick Cart,
  or the browser will not let the helper close the tab, it opens the live
  Quick Cart site instead.

Quick Cart ignores helper notes that were queued before the current page was
opened, so old entries never show up as new results. If you need an old note,
add it again.

## Run it locally

Requires Node.js (the deploy workflow uses Node 22).

```sh
npm install
npm run dev       # start the dev server
npm run build     # production build into dist/
npm run preview   # serve the production build
npm run lint      # ESLint
```

Store and ZIP lookups use the OpenStreetMap Nominatim search API. In
development and preview, Vite forwards `/api/nominatim` requests to Nominatim,
so the browser has no cross-origin problems. The GitHub Pages build calls
Nominatim's public HTTPS endpoint directly. Nominatim's usage policy applies:
requests are rate-limited, and the public service is meant for light use.

### Project structure

- `src/App.jsx`: app state, tabs and saving to storage
- `src/components/StoreFinder.jsx`: location and ZIP search, nearby stores
- `src/components/GroceryList.jsx`: the list, aisle tags and the search button
- `src/useAisleHelper.js`: talks to the userscript helper
- `src/components/SavedAisles.jsx` and `src/components/TodoList.jsx`: the
  other two tabs
- `src/demo.js`: demo mode and its sample data
- `src/App.css` and `src/index.css`: styles (plain CSS)
- `public/open-walmart.html`: the "Opening Walmart" handoff page
- `public/aisle-finder-helper.user.js`: the userscript helper

## Deploy to GitHub Pages

`.github/workflows/deploy-pages.yml` builds the app and deploys it every time
a commit is pushed to `main`. In the repository's **Settings > Pages**, set
the source to **GitHub Actions**. The site is then published at
https://aishwarya27maiya.github.io/QuickCart/.
