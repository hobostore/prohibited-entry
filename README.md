# Prohibited Entry — N64 website

Static fan-project website for the Nintendo 64 mod. The public release is coming soon; no game files are included.

GitHub Pages: the site is served from the repository root of the main branch. The logo is the project's supplied artwork.

The Downloads page is the in-browser ROM patcher. A public patch download is not listed until a public release is ready.

The home page includes the approved N64 alpha release trailer, with a poster and on-demand video playback. The original high-resolution trailer is preserved separately.

Pages: Home and trailer (index.html), Downloads (downloads.html), Features (features.html), About (about.html). All share style.css. Old fragment links on the homepage redirect to the appropriate page.

## Browser patcher

Downloads includes an in-browser BPS1 patcher, running in a worker and checking input, patch and output cryptographic hashes and BPS CRCs. No ROM or BPS bytes are posted to the site. Tests run with Node 24: `node --test tests/patcher.test.mjs`.

`release.json` describes the exact 0.77 Alpha preview. A null patch URL means the user must choose the verified local BPS file. Do not commit a release patch or change the public release status before redistribution permissions are cleared and publication is approved. When approved, provide the same-origin BPS asset and its verified manifest URL, and enable the public download separately. No base or patched ROM should ever be hosted.
