# MK & Sons CNC Studio

Open `index.html` in Chrome or Edge. Keep this folder together. The site uses plain HTML, CSS, and JavaScript with Google Fonts and can open directly from File Explorer.

The preview uses ArtNation3D’s public theme styles with permission. MK & Sons markup and local interactions live in the HTML, `app.js`, and `studio-overrides.css`. The public theme and its effects are in `reference-theme.css` and `reference-effects.css`.

## Add your designs

- Replace the sample entries in `designs.js`. Keep each design code unique. Put newest entries at the top, use whole rupees for the price, and use `null` to request a quote. Add words or alternate spellings to `keywords` to make designs easier to find.
- Put public preview images in `images/` and update the image paths and alt text. Keep your production files private. Sample labels, the gallery’s illustrations, and the procedural 3D demo are preview content. Replace them with real listings and workshop photographs before launch.
- The existing business WhatsApp number is set in `designs.js`. Update the phone link in `contact.html` and the WhatsApp fallback links in the HTML pages if the number changes. Verify each button opens the correct draft.

## Publish separately

Deploy this folder as the root of its own static site. Set `publicUrl` in `designs.js` to the new public address with a trailing slash, and update each page’s Open Graph image to an absolute URL. The new website uses WhatsApp enquiries. MK & Sons handles quotes, payments and file delivery in conversation.
