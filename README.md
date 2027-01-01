# XOTIC website

A static site for GitHub Pages. No build step, no backend, no libraries to download.

## Replace the live site

1. Download all six site files: `index.html`, `styles.css`, `content.js`, `engine.js`, `journey.js`, `app.js`.
2. Check the names are exact. A repeat download can be saved as `index (1).html`, which will not work.
3. Open your `xotic-web` repository on GitHub.
4. Choose **Add file**, then **Upload files**, and drop all six files in together.
   They go in the top level of the repository, next to the current `index.html`, which gets replaced.
5. Choose **Commit changes**.
6. Wait a few minutes, then open https://citox1.github.io/xotic-web/ and hard refresh
   (Ctrl+F5 on Windows, Cmd+Shift+R on a Mac; on a phone, open it in a private tab).

To go back, open the commit history of `index.html` on GitHub and restore the earlier version.

## What each file does

| File | What is in it | Edit it when |
| --- | --- | --- |
| `content.js` | Settings (YouTube link, email, social links), games, guides, tier lists, codes, FAQs | Adding or changing content |
| `index.html` | Page structure and the words in the five chapters | Rewording a chapter or a page heading |
| `styles.css` | All layout and styling | Changing how things look |
| `journey.js` | Scroll timeline, camera path, what appears in each chapter | Changing the choreography |
| `engine.js` | The WebGL 2 renderer: letter shapes, chrome, sea, ribbons, effects | Changing the 3D look |
| `app.js` | Guides, tier lists, codes, hubs, search, Ask Xotic, navigation | Changing how features behave |

## Chapter text timing

In `index.html`, `data-in` is the point where a piece of text appears, counted in screens
scrolled from the start of its chapter (a chapter is 3 screens long). `data-tin` and
`data-tout` are the phone timings.

## Testing helpers

- `?flat` shows the version used when a browser has no WebGL 2.
- `?q=1` locks the 3D resolution instead of adapting it to the device.
