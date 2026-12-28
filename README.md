# MK & Sons CNC Studio

Open `index.html` in Chrome or Edge. Keep this folder together. The site uses plain HTML, CSS, and JavaScript with Google Fonts and can open directly from File Explorer.

The design is in `theme.css`, with local interactions in `app.js`.

## Add your designs

- Replace the sample entries in `designs.js`. Keep each design code unique. Put newest entries at the top, use whole rupees for the price, and use `null` to request a quote. Add words or alternate spellings to `keywords` to make designs easier to find.
- Put public preview images in `images/` and update the image paths and alt text. Keep your production files private. Sample labels, the gallery’s illustrations, and the procedural 3D demo are preview content. Replace them with real listings and workshop photographs before launch.
- The existing business WhatsApp number is set in `designs.js`. Update the phone link in `contact.html` and the WhatsApp fallback links in the HTML pages if the number changes. Verify each button opens the correct draft.

- Hindi wording is in `hindi.js`. When you add a design or change English text, add the matching Hindi there; anything missing shows in English. Link to `?lang=hi` on any page to open it in Hindi.

## Publish separately

Deploy this folder as the root of its own static site. The site address is set in `publicUrl` in `designs.js`, and in the canonical and Open Graph tags, `sitemap.xml` and `robots.txt`; update them all if the domain changes. Add each new design to `sitemap.xml`. The new website uses WhatsApp enquiries. MK & Sons handles quotes, payments and file delivery in conversation.
