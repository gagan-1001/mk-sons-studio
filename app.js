"use strict";

const find = (query, root = document) => root.querySelector(query);
const formatPrice = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
});
const params = new URLSearchParams(location.search);

// Language: a shared ?lang=hi or ?lang=en link wins, then the visitor's last choice.
function saveLanguage(value) {
  try {
    localStorage.setItem("language", value);
    return true;
  } catch {
    return false; // Storage can be blocked, so the address carries the choice instead.
  }
}
let language = "en";
if (["en", "hi"].includes(params.get("lang"))) {
  language = params.get("lang");
  saveLanguage(language);
} else {
  try { if (localStorage.getItem("language") === "hi") language = "hi"; } catch { /* Stay in English. */ }
}
const hindi = language === "hi";

// Hindi wording comes from hindi.js, keyed by the English text.
function t(text, values = {}) {
  const wording = hindi && Object.hasOwn(HINDI, text) ? HINDI[text] : text;
  return wording.replace(/\{(\w+)\}/g, (match, key) => key in values ? values[key] : match);
}

function translatePage() {
  document.documentElement.lang = "hi-IN";
  document.title = t(document.title);
  const summary = find('meta[name="description"]');
  summary.content = t(summary.content);
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode.data.trim();
    if (text) walker.currentNode.data = walker.currentNode.data.replace(text, () => t(text));
  }
  for (const name of ["aria-label", "placeholder", "alt"]) {
    document.querySelectorAll(`body [${name}]`).forEach((element) => element.setAttribute(name, t(element.getAttribute(name))));
  }
}
if (hindi) translatePage();

const languageButton = find("[data-language]");
if (hindi) {
  languageButton.textContent = "English";
  languageButton.lang = "en";
}
languageButton.addEventListener("click", () => {
  const next = hindi ? "en" : "hi";
  const address = new URL(location.href);
  if (saveLanguage(next)) address.searchParams.delete("lang");
  else address.searchParams.set("lang", next);
  if (address.href === location.href) location.reload();
  else location.replace(address);
});
// A page restored by the back button may still be in the other language.
addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  try { if ((localStorage.getItem("language") || "en") !== language) location.reload(); } catch { /* Keep the page. */ }
});

function html(value) {
  const element = document.createElement("span");
  element.textContent = value;
  return element.innerHTML.replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function chat(message) {
  return `https://wa.me/${STUDIO.whatsapp}?text=${encodeURIComponent(message)}`;
}

function detailLink(design) {
  return `design.html?id=${encodeURIComponent(design.code)}`;
}

function designChat(design, details = {}) {
  const base = STUDIO.publicUrl || (location.protocol === "file:" ? "" : location.href);
  const link = base ? new URL(detailLink(design), base).href : "";
  const given = Object.entries(details).filter(([, value]) => value.trim()).map(([label, value]) => `${t(label)}: ${value.trim()}`);
  return chat([
    t("Hi MK & Sons, I’m interested in {title} ({code}).", design),
    link,
    ...given,
    t("Please confirm the available formats, price and delivery."),
  ].filter(Boolean).join("\n"));
}

function designImage(design) {
  const tone = design.code ? ' class="relief"' : "";
  return `<img${tone} src="${html(design.image)}" alt="${html(design.alt)}" width="600" height="600" loading="lazy">`;
}

// The Hindi dot is ignored, so घोडा finds घोड़ा.
function searchKey(value) {
  return value.toLowerCase().normalize("NFKC").replaceAll("\u093c", "").replace(/[^\p{L}\p{M}\p{N}]/gu, "");
}

// Split a design code or code-like query: MK-S-02, mks2, S2 and 2 are all accepted.
function parseCode(value) {
  const match = value.trim().match(/^(mk)?[\s-]*([a-z])?[\s-]*0*(\d+)$/i);
  return match && { prefix: Boolean(match[1] || match[2]), series: (match[2] || "").toUpperCase(), number: match[3] };
}

function matchesSearch(design, query) {
  const wanted = parseCode(query);
  if (wanted) {
    const code = parseCode(design.code);
    // A bare number finds that number in every series; a fuller code is exact.
    return code?.number === wanted.number && (!wanted.prefix || code.series === wanted.series);
  }
  return query.trim().split(/\s+/).map(searchKey).filter(Boolean).every((term) => {
    const singular = term.length > 3 && term.endsWith("s") ? term.slice(0, -1) : term;
    // Match from the start of a word so "om" does not find "bloom".
    return design.words.some((word) => word.startsWith(singular));
  });
}

// Search covers both languages, whichever one is showing.
for (const design of DESIGNS) {
  const [title, scene] = HINDI_DESIGNS[design.code] || [];
  design.words = [design.code, design.title, design.type, design.collection, design.description,
    ...design.formats, ...design.keywords, title, scene, HINDI[design.collection]]
    .filter(Boolean).join(" ").split(/[\s-]+/).map(searchKey).filter(Boolean);
  if (hindi && title) {
    design.title = title;
    design.alt = t("{scene} – 3D CNC relief design {code}", { scene, code: design.code });
    design.description = t("{scene}. Ask about available formats, dimensions and pricing.", { scene });
  }
}

function card(design) {
  return `<a class="tile card" href="${detailLink(design)}"><span class="tile__img">${designImage(design)}</span>
    <span class="tile__txt"><b class="code">${html(design.code)}</b><span class="tile__name">${html(design.title)}</span>
    <small>${html(t(design.collection))}</small></span></a>`;
}

const menu = find(".top__menu");
const navigation = find("#navigation");
function showMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  navigation.classList.toggle("is-open", open);
}
menu.addEventListener("click", () => showMenu(menu.getAttribute("aria-expanded") === "false"));
navigation.addEventListener("click", (event) => { if (event.target.closest("a")) showMenu(false); });
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    showMenu(false);
    menu.focus();
  }
});

// The native dialog keeps focus inside, closes on Escape and returns focus to its opener.
const quickSearch = find("#quick-search");
const quickQuery = find("#quick-query");
const quickResults = find(".finder__results");
function openSearch() {
  if (document.querySelector("dialog[open]")) return;
  showMenu(false);
  quickSearch.showModal();
  quickQuery.focus();
}
document.querySelectorAll("[data-find]").forEach((button) => button.addEventListener("click", openSearch));
find(".finder__close").addEventListener("click", () => quickSearch.close());
quickSearch.addEventListener("click", (event) => { if (event.target === quickSearch) quickSearch.close(); });
quickQuery.addEventListener("input", () => {
  const query = quickQuery.value.trim();
  find(".finder__idle").hidden = Boolean(query);
  if (!query) { quickResults.replaceChildren(); return; }
  const matches = DESIGNS.filter((design) => matchesSearch(design, query));
  quickResults.innerHTML = matches.length ? matches.slice(0, 6).map((design) =>
    `<a href="${detailLink(design)}">${designImage(design)}
      <span><b class="code">${html(design.code)}</b><small>${html(design.title)} · ${html(t(design.collection))}</small></span></a>`).join("")
    : `<p>${t("No designs found. Try another word, or send us a photo on WhatsApp.")}</p>`;
});
document.addEventListener("keydown", (event) => {
  if (event.key === "/" && !event.target.closest("input, textarea, select, [contenteditable]")) {
    event.preventDefault();
    openSearch();
  }
});
document.querySelectorAll("[data-chat]").forEach((link) => {
  link.href = chat(t("Hi MK & Sons, I’d like to ask about a CNC design or service."));
});
document.querySelectorAll("[data-service]").forEach((link) => {
  link.href = chat(t("Hi MK & Sons, I’d like a quote for {service}.\nMaterial:\nDimensions:\nQuantity:\nI can attach a reference photo here.", { service: t(link.dataset.service) }));
});

const quoteForm = find("#quote-form");
if (quoteForm) {
  const inchesPerUnit = { ft: 12, in: 1, mm: 1 / 25.4, cm: 1 / 2.54 };
  const currency = new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2,
  });
  const squareFeet = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 6 });
  const quoteOutput = find("#quote-output");
  const result = find("#quote-result");
  const sendQuote = find("#quote-chat");

  function clearEstimate() {
    result.replaceChildren();
    sendQuote.hidden = true;
    quoteOutput.hidden = true;
  }

  function billedInches(inches) {
    const steps = inches / 3;
    const nearest = Math.round(steps);
    // Equivalent input in mm or cm can land just above a step due to binary rounding.
    const stable = Math.abs(steps - nearest) <= Number.EPSILON * Math.abs(steps) * 4;
    return Math.max(12, (stable ? nearest : Math.ceil(steps)) * 3);
  }

  quoteForm.addEventListener("input", clearEstimate);
  quoteForm.addEventListener("submit", (event) => {
    event.preventDefault();
    clearEstimate();
    const { material, work, unit, length, width, height } = Object.fromEntries(new FormData(quoteForm));
    const thickness = Number(height);
    const factor = inchesPerUnit[unit];
    const billedLength = billedInches(Number(length) * factor);
    const billedWidth = billedInches(Number(width) * factor);
    const area = billedLength / 12 * (billedWidth / 12);
    quoteOutput.hidden = false;
    if (!(Number(length) > 0 && Number(width) > 0 && thickness > 0 && Number.isFinite(area))) {
      result.textContent = t("Enter a length, width and thickness greater than zero.");
      return;
    }

    let rate = null;
    if (work === "3D") rate = 300;
    else if (thickness <= 12) rate = 50;
    else if (thickness <= 17) rate = 75;
    else if (thickness <= 25) rate = 100;

    const total = rate === null ? null : area * rate;
    if (total !== null && !Number.isFinite(total)) {
      result.textContent = t("Those dimensions are too large for the calculator.");
      return;
    }
    const displayArea = squareFeet.format(area);
    const billedSize = t("{length} × {width} in ({area} sq ft)", { length: billedLength, width: billedWidth, area: displayArea });
    const calculation = total === null
      ? t("2D cutting above 25 mm needs a manual quote.")
      : t("{area} sq ft × {rate}/sq ft", { area: displayArea, rate: currency.format(rate) });
    const headline = document.createElement("strong");
    headline.textContent = total === null ? t("Request a quote") : t("Estimated price {price}", { price: currency.format(total) });
    const breakdown = document.createElement("p");
    breakdown.textContent = `${t("Billed size: {size}", { size: billedSize })}${hindi ? "।" : "."} ${calculation}`;
    result.append(headline, breakdown);

    sendQuote.href = chat([
      t("Hi MK & Sons, please confirm a CNC quote for one piece."),
      t("Material: {material}", { material }),
      t("Work: {work}", { work }),
      t("Length × width: {length} × {width} {unit}", { length, width, unit }),
      t("Thickness: {height} mm", { height }),
      t("Billed size: {size}", { size: billedSize }),
      total === null ? calculation : t("Estimate: {price} at {rate}/sq ft.", { price: currency.format(total), rate: currency.format(rate) }),
    ].join("\n"));
    sendQuote.hidden = false;
  });
}

const featured = find("#featured");
if (featured) {
  featured.innerHTML = DESIGNS.filter((design) => design.featured).map(card).join("");
  find("#stats-designs").parentElement.textContent = t("Browse {count} designs", { count: DESIGNS.length });
}

// Home tiles: the catalogue collections first, then searches for popular subjects.
const tiles = find("#collection-tiles");
if (tiles) {
  tiles.innerHTML = [
    { name: "Floral", collection: "Floral", cover: "MK-5" },
    { name: "Gods", collection: "Gods", cover: "MK-G-8" },
    { name: "Scenery", collection: "Scenery", cover: "MK-S-3" },
    { name: "Peacock", q: "peacock", cover: "MK-11" },
    { name: "Lotus", q: "lotus", cover: "MK-10" },
    { name: "Radha Krishna", q: "krishna", cover: "MK-6" },
    { name: "Horses", q: "horse", cover: "MK-S-7" },
    { name: "Birds", q: "bird", cover: "MK-17" },
    { name: "Leaves", q: "leaves", cover: "MK-7" },
    { name: "Abstract", q: "abstract", cover: "MK-S-8" },
  ].map(({ name, collection, q, cover }) => {
    const count = DESIGNS.filter((design) => collection ? design.collection === collection : matchesSearch(design, q)).length;
    const link = new URLSearchParams(collection ? { collection } : { q });
    return `<a class="tile" href="catalogue.html?${link}"><span class="tile__img">${designImage(DESIGNS.find((design) => design.code === cover))}</span>
      <span class="tile__txt"><strong class="tile__title">${t(name)}</strong><small>${t("{count} designs", { count })}</small></span></a>`;
  }).join("");
}

const filters = find("#filters");
if (filters) {
  const fields = filters.elements;
  const batchSize = 24;
  let limit = batchSize;
  const more = find("#more");
  for (const name of new Set(DESIGNS.map((design) => design.collection))) {
    const count = DESIGNS.filter((design) => design.collection === name).length;
    fields.collection.add(new Option(`${t(name)} (${count})`, name));
  }
  for (const field of ["q", "type", "collection", "sort"]) {
    const value = params.get(field);
    if (value && (field === "q" || Array.from(fields[field].options).some((option) => option.value === value))) {
      fields[field].value = value;
    }
  }

  const byName = (a, b) => a.title.localeCompare(b.title, language);
  function renderCatalogue() {
    const { q, type, collection, sort } = Object.fromEntries(new FormData(filters));
    const matches = DESIGNS.filter((design) => matchesSearch(design, q)
      && (!type || type === design.type) && (!collection || collection === design.collection));
    if (sort === "oldest") matches.reverse();
    if (sort === "az") matches.sort(byName);
    if (sort === "za") matches.sort((a, b) => byName(b, a));
    find("#result-count").innerHTML = `<b>${matches.length}</b> ${t(matches.length === 1 ? "design" : "designs")}`;
    find("#catalogue").innerHTML = matches.length ? matches.slice(0, limit).map(card).join("")
      : `<div class="empty"><p>${type === "2D" && !DESIGNS.some((design) => design.type === "2D")
        ? t("2D designs are coming soon.") : t("No designs match.")}</p><button class="link" type="button" data-clear>${t("Show all designs")}</button></div>`;
    more.hidden = matches.length <= limit;

    const current = new URLSearchParams();
    Object.entries({ q, type, collection, sort }).forEach(([key, value]) => { if (value) current.set(key, value); });
    const next = new URL(location.href);
    next.search = current.toString();
    try { history.replaceState(null, "", next); } catch {
      // Some browsers restrict address changes for files opened offline.
    }
  }
  filters.addEventListener("input", () => { limit = batchSize; renderCatalogue(); });
  filters.addEventListener("submit", (event) => { event.preventDefault(); renderCatalogue(); });
  find("#catalogue").addEventListener("click", (event) => {
    if (!event.target.closest("[data-clear]")) return;
    for (const field of ["q", "type", "collection", "sort"]) fields[field].value = "";
    limit = batchSize;
    renderCatalogue();
    fields.q.focus();
  });
  more.addEventListener("click", () => {
    const firstNew = limit;
    limit += batchSize;
    renderCatalogue();
    find("#catalogue").children[firstNew]?.focus();
  });
  renderCatalogue();
}

function addZoom() {
  const dialog = document.createElement("dialog");
  dialog.className = "zoom";
  dialog.setAttribute("aria-label", t("Enlarged design preview"));
  dialog.innerHTML = `<div class="zoom__tools"><button type="button" class="btn btn--line" data-scale="-1">${t("Zoom out")}</button>
    <button type="button" class="btn btn--line" data-scale="1">${t("Zoom in")}</button><button type="button" class="btn btn--line" data-close>${t("Close")}</button></div>
    <div class="zoom__scroll" tabindex="0" aria-label="${t("Scroll enlarged preview")}"><img alt=""></div>`;
  document.body.append(dialog);
  const image = find("img", dialog);
  let zoom = 1;
  function setZoom(value) {
    zoom = Math.max(1, Math.min(3, value));
    image.style.width = `${zoom * 100}%`;
  }
  document.querySelectorAll(".zoom-trigger").forEach((button) => button.addEventListener("click", () => {
    const source = find("img", button);
    image.src = source.src;
    image.alt = source.alt;
    image.className = source.className;
    setZoom(1);
    dialog.showModal();
    find("[data-close]", dialog).focus();
  }));
  dialog.addEventListener("click", (event) => {
    const scaleButton = event.target.closest("[data-scale]");
    if (scaleButton) setZoom(zoom + Number(scaleButton.dataset.scale) * .5);
    if (event.target.closest("[data-close]") || event.target === dialog) dialog.close();
  });
}

const detail = find("#design");
if (detail) {
  const design = DESIGNS.find((item) => item.code.toUpperCase() === (params.get("id") || "").toUpperCase());
  const trail = (extra) => `<nav class="crumbs" aria-label="${t("Breadcrumb")}"><ol><li><a href="index.html">${t("Home")}</a></li>
    <li><a href="catalogue.html">${t("Catalogue")}</a></li>${extra}</ol></nav>`;
  if (!design) {
    detail.innerHTML = `${trail("")}<h1>${t("Design unavailable")}</h1><p class="lead">${t("This code is not in the catalogue.")}</p>
      <p class="acts"><a class="btn btn--gold btn--lg" href="catalogue.html">${t("Browse the catalogue")}</a></p>`;
    detail.classList.add("inner");
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.append(robots);
  } else {
    const collectionLink = `catalogue.html?collection=${encodeURIComponent(design.collection)}`;
    document.title = `${design.title} (${design.code}) | MK & Sons Studio`;
    find('meta[name="description"]').content = design.description;
    find('meta[property="og:title"]').content = document.title;
    find('meta[property="og:description"]').content = design.description;
    const address = new URL(detailLink(design), STUDIO.publicUrl || location.href).href;
    find('meta[property="og:url"]').content = address;
    find('meta[property="og:image"]').content = new URL(design.image, STUDIO.publicUrl || location.href).href;
    find('meta[property="og:image:alt"]').content = design.alt;
    document.querySelectorAll('meta[property="og:image:width"], meta[property="og:image:height"]').forEach((tag) => tag.remove());
    const canonical = document.createElement("link");
    canonical.rel = "canonical";
    canonical.href = address;
    const trailData = document.createElement("script");
    trailData.type = "application/ld+json";
    const step = (name, path, index) => ({ "@type": "ListItem", position: index + 1, name, item: new URL(path, address).href });
    trailData.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      step(t("Home"), "./", 0), step(t("Catalogue"), "catalogue.html", 1), step(design.title, detailLink(design), 2),
    ] });
    document.head.append(canonical, trailData);
    const options = (values) => `<option value="">${t("Choose")}</option>${values.map((value) => `<option>${t(value)}</option>`).join("")}`;
    detail.innerHTML = `${trail(`<li><a href="${collectionLink}">${html(t(design.collection))}</a></li><li aria-current="page">${html(design.code)}</li>`)}
      <div class="item__grid">
        <div class="item__media"><div class="pocket"><button type="button" class="zoom-trigger" aria-label="${html(t("Enlarge {title}", design))}">${designImage(design)}
          <span class="zoom-hint">${t("View larger")}</span></button></div></div>
        <div class="item__info">
          <p class="code">${html(design.code)}</p><h1>${html(design.title)}</h1>
          <dl class="specs"><div><dt>${t("Type")}</dt><dd>${html(t("{type} relief", design))}</dd></div>
            <div><dt>${t("Formats")}</dt><dd>${html(design.formats.join(", ") || t("On request"))}</dd></div>
            <div><dt>${t("Size")}</dt><dd>${html(design.dimensions || t("On request"))}</dd></div>
            <div><dt>${t("Price")}</dt><dd>${design.price == null ? t("On request") : formatPrice.format(design.price)}</dd></div></dl>
          <form class="panel" id="design-quote"><h2>${t("Ask for a price")}</h2>
            <label class="field"><span>${t("Size")}</span><input name="Size" placeholder="${t("24 × 36 in")}" autocomplete="off"></label>
            <label class="field"><span>${t("Depth")}</span><input name="Depth" placeholder="12 mm" autocomplete="off"></label>
            <label class="field"><span>${t("Your software")}</span><select name="Software">${options(["ArtCAM", "Vectric Aspire", "Carveco", "Fusion", "Other"])}</select></label>
            <label class="field"><span>${t("I need")}</span><select name="Need">${options(["Design file", "Carved piece", "Not sure yet"])}</select></label>
            <a class="btn btn--wa" id="design-chat" href="${html(designChat(design))}">${t("Get quote on WhatsApp")}</a>
            <p>${t("Leave a box empty if you are not sure. We will ask.")}</p></form>
          <p class="note">${t("Formats, price and delivery are confirmed on WhatsApp.")}</p>
          <button class="link" id="copy" type="button">${t("Copy design code")}</button> <span role="status" id="copy-state" class="note"></span>
        </div>
      </div>
      <div class="prose"><h2>${t("About this design")}</h2><p>${html(design.description)}</p></div>`;

    const quote = find("#design-quote");
    quote.addEventListener("input", () => {
      find("#design-chat").href = designChat(design, Object.fromEntries(new FormData(quote)));
    });
    quote.addEventListener("submit", (event) => { event.preventDefault(); find("#design-chat").click(); });
    find("#copy").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(design.code);
        find("#copy-state").textContent = t("Copied.");
      } catch {
        find("#copy-state").textContent = design.code;
      }
    });

    const related = find("#related");
    related.innerHTML = `<div class="wrap"><div class="head"><h2>${html(t("More from {collection}", { collection: t(design.collection) }))}</h2><a class="link" href="${collectionLink}">${t("See all →")}</a></div>
      <div class="cards">${DESIGNS.filter((item) => item !== design && item.collection === design.collection).slice(0, 8).map(card).join("")}</div></div>`;
    related.hidden = false;
    addZoom();
  }
}

const gallery = find("#gallery") || find("#home-gallery");
if (gallery) {
  const examples = [
    { title: "Contour engraving", image: "images/wave.svg", alt: "Illustration of contour lines engraved in wood" },
    { title: "Lattice cutting", image: "images/lattice.svg", alt: "Illustration of a geometric plywood screen" },
    { title: "Relief carving", image: "images/floral.svg", alt: "Illustration of a carved floral panel" },
  ];
  for (const example of examples) {
    example.work = hindi ? t(example.title) : example.title.toLowerCase();
    example.title = t(example.title);
    example.alt = t(example.alt);
  }
  gallery.innerHTML = examples.map((design) => `<article class="tile">
    <button type="button" class="zoom-trigger" aria-label="${html(t("Enlarge {title}", design))}">${designImage(design)}</button>
    <div class="tile__txt"><h2 class="tile__title">${html(design.title)}</h2><small>${t("Illustration")}</small>
    <a class="link" href="${html(chat(t("Hi MK & Sons, I’d like to request a quote for {work}.", design)))}">${t("Request similar work →")}</a></div></article>`).join("");
  addZoom();
}

const heroModel = find("#hero-model");
if (heroModel) {
  const scene = find(".mk-marble-scene", heroModel);
  let yaw = 0;
  let pitch = -3;
  let scale = 1;
  let drag = null;

  function updateMarble() {
    scene.style.setProperty("--marble-yaw", `${yaw}deg`);
    scene.style.setProperty("--marble-pitch", `${pitch}deg`);
    scene.style.setProperty("--marble-scale", scale);
  }

  function rotateMarble(dx, dy) {
    yaw = Math.max(-34, Math.min(34, yaw + dx));
    pitch = Math.max(-18, Math.min(18, pitch + dy));
    updateMarble();
  }

  scene.addEventListener("pointerdown", (event) => {
    if (drag || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    scene.setPointerCapture(event.pointerId);
    scene.classList.add("is-dragging");
  });
  scene.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    rotateMarble((event.clientX - drag.x) * .24, (drag.y - event.clientY) * .2);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  for (const eventName of ["pointerup", "pointercancel", "lostpointercapture"]) {
    scene.addEventListener(eventName, (event) => {
      if (drag?.id !== event.pointerId) return;
      drag = null;
      scene.classList.remove("is-dragging");
    });
  }
  scene.addEventListener("keydown", (event) => {
    const step = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[event.key];
    if (!step) return;
    event.preventDefault();
    rotateMarble(...step);
  });
  heroModel.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.view === "reset") {
        yaw = 0;
        pitch = -3;
        scale = 1;
      } else {
        scale = Math.max(.75, Math.min(1.25, scale + (button.dataset.view === "in" ? .125 : -.125)));
      }
      updateMarble();
    });
  });
}
