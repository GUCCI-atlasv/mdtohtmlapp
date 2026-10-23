# Marketing artwork

Eight PNGs from the September 11 asset request. Exact paths, dimensions and alt text are in `marketing-assets.json`.

- Three existing converter pages use their respective OG PNGs for Open Graph and Twitter cards.
- The cheat sheet uses its cover both inline and for social cards. Its source is maintained in `content/cheatsheet.json` and `build/gen-cheatsheet.js`.
- The privacy page uses `privacy-no-upload.png`. The diagram concerns local document processing; network-backed features are outside that claim.
- The three PDF-to-Markdown images are prepared for a future page. They are illustrative artwork, not screenshots of a shipping converter. This repository currently has no PDF-to-Markdown page.
- Video is deferred at the user's request.

Regenerate with `python3 build/gen-marketing-assets.py` (Pillow required). On macOS it uses system Arial fonts; elsewhere set `ASSET_FONT_DIR` to a directory containing `Arial.ttf` and `Arial Bold.ttf`.

Run `npm run check` after changing page integration.
