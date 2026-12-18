# KatX

KatX combines Veil word protection, Still wallpapers, and Open Pages to Text in one Chrome extension. It runs locally without an account or analytics service. The tab manager uses Chrome’s cached favicons and icons embedded in tabs.

[Download KatX.zip](https://github.com/katherinebytes/KatX/releases/latest/download/KatX.zip) · [Website](https://katx.k8i.xyz/) · [All releases](https://github.com/katherinebytes/KatX/releases)

## Install and open

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Choose **Load unpacked**, then select the `extension` folder. If using `KatX.zip`, extract it first and select the folder containing `manifest.json`.
3. Pin KatX from Chrome’s Extensions menu. Refresh open websites once to start Veil on those pages.

Click the KatX toolbar icon to open its tab manager. Tabs are grouped by exact hostname across windows. Click a domain to switch to a matching tab, or click × to close that domain’s tabs. Groups default to most tabs first; search and the list order selector help find groups, and **Sort browser tabs by domain** reorders tabs within each window. **CDG** closes discarded generic tabs, **CG** closes generic tabs, and **CD** closes discarded tabs. Generic tabs are X Home, YouTube home, Google home and New Tab pages. The buttons operate across windows in the same browsing mode, regardless of the search filter. **Download tab URLs** is available at the top. Select **Veil** or **Wallpapers** to reach the other tools. Chrome can dismiss the toolbar popup when closing the active tab changes browser focus. Open a new tab to see Still. Move the pointer to the bottom-right corner or press **S** with the page focused to open the drawer. Press **Escape** to close it. Chrome’s `chrome://extensions/shortcuts` page lets you assign a shortcut to **Download open tab URLs**.

## Updates

Open **Tabs → Check for updates**. This sends a request to GitHub for the latest public release. It runs only when clicked. Your tabs, hidden words and wallpapers stay on your machine.

Extract the new ZIP over the folder you loaded, then click **Reload** for KatX at `chrome://extensions`. Keep the same folder and Chrome profile. Removing KatX deletes its local storage. Chrome won’t automatically replace an unpacked extension.

## Bring over your existing data

### Still

Before upgrading, open standalone Still and use **Storage and backup → Export backup**. Then use **Load unpacked** to select KatX in the same profile. KatX carries Still’s public manifest key and opens the same vault, including its saved order, settings, and sequence position. Keep Still installed until you’ve backed it up. Removing an extension in Chrome also removes its data. If the old build used a different ID or profile, use **Restore backup** in KatX to bring over the library and settings. A backup contains images and settings. The live vault also keeps the sequence position.

### Veil

1. Open the original Veil popup, right-click inside it, and choose **Inspect**.
2. In DevTools, choose **Application → Extension Storage → Local**. Double-click the value for the `settings` key, select and copy its JSON, and press **Escape** to leave the table unchanged. This view is available in Chrome 132 and later. In earlier Chrome versions, type `copy(JSON.stringify((await chrome.storage.local.get('settings')).settings))` into the Console for the original Veil popup. If there is no `settings` entry, Veil is using its default empty list.
3. Open KatX, expand **Import from Veil**, and paste the JSON. Choose **Review import**, then **Merge and apply**. KatX merges the lists and applies the original protection switch state.

Once the KatX list and wallpapers are visible, you can disable the separate Veil and Open Pages extensions. Chrome can use only one New Tab override at a time.

## Behavior

- **Veil** masks case-insensitive whole words and literal phrases on supported HTTP and HTTPS pages. Click a cover or activate it with Enter or Space. On a link or button, the first click reveals and the next activates the control. The original words stay in the page, so use Veil for visual spoilers. Editable fields stay editable. Supported read-only and disabled text fields receive visual covers. Native image right-click restoration is active independently of the word protection switch.
- **Still** keeps original files in its local vault and offers sequential or random wallpaper selection, fit and HDR controls, timed slideshow, and transition previews. Mark images with the moon for Night mode; Auto follows the system appearance. Day mode includes every image. **Download wallpapers** saves the original files in a new dated KatXWallpapers folder in Chrome's downloads location. HDR depends on Chrome, the original file, and your display. Chrome uses its own New Tab page in incognito windows.
- Right-click a webpage for commands to close its domain or sort browser tabs. Sorting keeps pinned tabs in their pinned section. Incognito tabs are managed separately from normal tabs.
- **Open Pages** includes URLs from all Chrome windows available to the extension, with duplicate URLs retained and lines sorted by hostname and URL. Downloads use the local date. Incognito tabs are available when you enable **Allow in Incognito** for KatX.

## Development

Chrome 120 or later. Run `npm ci` and `npx playwright install chromium` for the tests. The runtime files are ready to load as-is. Material Web and Roboto are bundled locally with their licenses under `extension/vendor`.

- `npm test` runs the matcher and tab export checks.
- `npm run test:browser` runs the ported Veil and Still suites and installed-extension integration tests. Install Playwright and Chromium for these tests, or set `PLAYWRIGHT_MODULE` and `CHROME_EXECUTABLE` to existing installations. Tests use disposable browser profiles and write screenshots to `tests/artifacts`.
- To include the legacy checks in the browser suite, set `LEGACY_STILL_DIR` to the original Still directory containing `manifest.json` and `LEGACY_OPEN_PAGES_JS` to the original Open Pages `background.js`. These tests compare KatX against the original implementations.
- `npm run package` produces `KatX.zip` with the manifest at its root.


Push extension changes to `main` to run the tests and publish a ZIP with its SHA-256 checksum. The first release uses the version in `package.json` and `extension/manifest.json`. Further builds of that version increment a fourth number in the ZIP. Bump both files together to start a new version. Website files come from k8i.xyz on the separate `gh-pages` branch.
