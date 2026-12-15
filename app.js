"use strict";

const find = (query, root = document) => root.querySelector(query);
const formatPrice = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
});
const params = new URLSearchParams(location.search);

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

function designChat(design) {
  const base = STUDIO.publicUrl || (location.protocol === "file:" ? "" : location.href);
  const link = base ? new URL(detailLink(design), base).href : "";
  return chat([
    `Hi MK & Sons, I’m interested in ${design.title} (${design.code}).`,
    link,
    "Please confirm the available formats, price and delivery. My preferred format or size is:",
  ].filter(Boolean).join("\n"));
}

function designImage(design) {
  return `<img src="${html(design.image)}" alt="${html(design.alt)}" width="720" height="510" loading="lazy">`;
}

function priceLabel(design) {
  return design.price == null ? "Request a quote" : formatPrice.format(design.price);
}

function formatLabel(design) {
  return design.formats.length ? design.formats.join(" / ") : "Ask about formats";
}

function searchKey(value) {
  return value.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{M}\p{N}]/gu, "");
}

function matchesSearch(design, query) {
  const text = searchKey([design.code, design.title, design.type, design.collection,
    design.description, ...design.formats, ...design.keywords].join(" "));
  return query.trim().split(/\s+/).map(searchKey).filter(Boolean).every((word) => text.includes(word));
}

function card(design) {
  return `<article class="ans-card card">
    <a class="ans-card__media" href="${detailLink(design)}" tabindex="-1">${designImage(design)}
      <span class="mk-card-tag ans-mono">${html(design.type)}</span></a>
    <div class="ans-card__body card-body">
      <span class="ans-mono">${html(design.code)}</span>
      <h3 class="ans-card__title"><a href="${detailLink(design)}">${html(design.title)}</a></h3>
      <p>${html(formatLabel(design))} · ${html(design.collection)}</p>
      <div class="mk-card-actions"><strong>${priceLabel(design)}</strong>
        <a class="ans-btn ans-btn--ghost" href="${html(designChat(design))}" aria-label="Enquire about ${html(design.title)} on WhatsApp">Enquire ↗</a></div>
    </div></article>`;
}

const menu = find(".menu");
function showMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  find("#navigation").classList.toggle("is-open", open);
}
menu.addEventListener("click", () => showMenu(menu.getAttribute("aria-expanded") === "false"));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    showMenu(false);
    menu.focus();
  }
});

const quickSearch = find("#quick-search");
const searchButton = find(".ans-searchbtn");
const quickQuery = find("#quick-query");
const quickResults = find(".ans-search__results");
const quickIdle = find(".ans-search__idle");
function showSearch(open) {
  quickSearch.hidden = !open;
  quickSearch.classList.toggle("is-open", open);
  if (open) { showMenu(false); quickQuery.focus(); }
  else searchButton.focus();
}
searchButton.addEventListener("click", () => showSearch(true));
find(".ans-search__close").addEventListener("click", () => showSearch(false));
quickSearch.addEventListener("click", (event) => {
  if (event.target === quickSearch) showSearch(false);
});
quickQuery.addEventListener("input", () => {
  const query = quickQuery.value.trim();
  quickIdle.hidden = Boolean(query);
  if (!query) { quickResults.replaceChildren(); return; }
  const matches = DESIGNS.filter((design) => matchesSearch(design, query));
  quickResults.innerHTML = matches.length ? matches.slice(0, 6).map((design) =>
    `<a class="ans-sr" href="${detailLink(design)}">${designImage(design)}
      <span><b>${html(design.code)}</b><small>${html(design.collection)} · ${html(formatLabel(design))}</small></span></a>`).join("")
    : '<p class="ans-search__msg">No designs found.</p>';
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !quickSearch.hidden) showSearch(false);
  if (event.key === "/" && !event.target.closest("input, textarea, select, [contenteditable]")) {
    event.preventDefault();
    showSearch(true);
  }
  if (event.key === "Tab" && !quickSearch.hidden) {
    const controls = [...quickSearch.querySelectorAll("input,button,a")].filter((item) => item.offsetParent);
    const [first] = controls;
    const last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
});
document.querySelectorAll("[data-chat]").forEach((link) => {
  link.href = chat("Hi MK & Sons, I’d like to ask about a CNC design or service.");
});
document.querySelectorAll("[data-service]").forEach((link) => {
  link.href = chat(`Hi MK & Sons, I’d like a quote for ${link.dataset.service}.\nMaterial:\nDimensions:\nQuantity:\nI can attach a reference photo here.`);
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
      result.textContent = "Enter a length, width and thickness greater than zero.";
      return;
    }

    let rate = null;
    if (work === "3D") rate = 300;
    else if (thickness <= 12) rate = 50;
    else if (thickness <= 17) rate = 75;
    else if (thickness <= 25) rate = 100;

    const total = rate === null ? null : area * rate;
    if (total !== null && !Number.isFinite(total)) {
      result.textContent = "Those dimensions are too large for the calculator.";
      return;
    }
    const displayArea = squareFeet.format(area);
    const billedSize = `${billedLength} × ${billedWidth} in (${displayArea} sq ft)`;
    const calculation = total === null
      ? "2D cutting above 25 mm needs a manual quote."
      : `${displayArea} sq ft × ${currency.format(rate)}/sq ft`;
    const headline = document.createElement("strong");
    headline.textContent = total === null ? "Request a quote" : `Estimated price ${currency.format(total)}`;
    const breakdown = document.createElement("p");
    breakdown.textContent = `Billed size: ${billedSize}. ${calculation}`;
    result.append(headline, breakdown);

    sendQuote.href = chat([
      "Hi MK & Sons, please confirm a CNC quote for one piece.",
      `Material: ${material}`,
      `Work: ${work}`,
      `Length × width: ${length} × ${width} ${unit}`,
      `Thickness: ${height} mm`,
      `Billed size: ${billedSize}`,
      total === null ? calculation : `Estimate: ${currency.format(total)} at ${currency.format(rate)}/sq ft.`,
    ].join("\n"));
    sendQuote.hidden = false;
  });
}

const featured = find("#featured");
if (featured) featured.innerHTML = DESIGNS.filter((design) => design.featured).map(card).join("");
const collections = find("#collections");
if (collections) {
  const groups = [...new Set(DESIGNS.map((design) => design.collection))];
  find("#stats-designs").textContent = DESIGNS.length;
  find("#stats-collections").textContent = groups.length;
  collections.innerHTML = groups.map((name, index) => {
    const designs = DESIGNS.filter((design) => design.collection === name);
    return `<a class="ans-col${index === 0 ? " ans-col--lead" : ""}" href="catalogue.html?collection=${encodeURIComponent(name)}">
      <div class="ans-col__img">${designImage(designs[0])}</div>
      <div class="ans-col__txt"><strong class="ans-col__name">${html(name)}</strong><span class="ans-col__count">${designs.length}</span></div></a>`;
  }).join("");
}

const filters = find("#filters");
if (filters) {
  const fields = filters.elements;
  const batchSize = 12;
  let limit = batchSize;
  const more = find("#more");
  for (const [field, values] of [
    ["collection", DESIGNS.map((design) => design.collection)],
    ["format", DESIGNS.flatMap((design) => design.formats)],
  ]) {
    [...new Set(values)].sort().forEach((value) => fields[field].add(new Option(value, value)));
  }
  if (fields.format.options.length === 1) {
    fields.format.options[0].textContent = "Formats pending";
    fields.format.disabled = true;
  }
  for (const field of ["q", "type", "collection", "format", "price", "sort"]) {
    const value = params.get(field);
    if (value && (field === "q" || Array.from(fields[field].options).some((option) => option.value === value))) {
      fields[field].value = value;
    }
  }
  if (location.hash === "#search") fields.q.focus();

  // Normalize reference codes, punctuation and spacing so MK001 matches MK-001.
  const sidebar = find("#collection-sidebar");
  sidebar.innerHTML = [...fields.collection.options].map((option) =>
    `<button type="button" data-collection="${html(option.value)}">${html(option.textContent)}</button>`).join("");
  const byName = (a, b) => a.title.localeCompare(b.title);
  function renderCatalogue() {
    const { q, type, collection, format, price, sort } = Object.fromEntries(new FormData(filters));
    const matches = DESIGNS.filter((design) => {
      const matchesPrice = !price || (price === "quote" ? design.price == null
        : design.price != null && (price === "under" ? design.price < 1000 : design.price >= 1000));
      return matchesSearch(design, q)
        && (!type || type === design.type) && (!collection || collection === design.collection)
        && (!format || design.formats.includes(format)) && matchesPrice;
    });
    if (sort === "oldest") matches.reverse();
    if (sort === "az") matches.sort(byName);
    if (sort === "za") matches.sort((a, b) => byName(b, a));
    if (sort === "low" || sort === "high") {
      const direction = sort === "low" ? 1 : -1;
      matches.sort((a, b) => Number(a.price == null) - Number(b.price == null)
        || ((a.price ?? 0) - (b.price ?? 0)) * direction);
    }
    find("#result-count").textContent = `${matches.length} ${matches.length === 1 ? "design" : "designs"}`;
    find("#catalogue").innerHTML = matches.length ? matches.slice(0, limit).map(card).join("")
      : type === "2D" && !DESIGNS.some((design) => design.type === "2D")
        ? '<p>2D designs are coming soon. <a href="catalogue.html?type=3D">Browse 3D designs ↗</a></p>'
        : "<p>No designs match. Try another keyword or clear the filters.</p>";
    more.hidden = matches.length <= limit;
    document.querySelectorAll("[data-type]").forEach((button) =>
      button.setAttribute("aria-pressed", String(type === button.dataset.type)));
    sidebar.querySelectorAll("button").forEach((button) =>
      button.setAttribute("aria-pressed", String(collection === button.dataset.collection)));

    const current = new URLSearchParams();
    Object.entries({ q, type, collection, format, price, sort }).forEach(([key, value]) => {
      if (value) current.set(key, value);
    });
    const next = new URL(location.href);
    next.search = current.toString();
    try { history.replaceState(null, "", next); } catch {
      // Some browsers restrict address changes for files opened offline.
    }
  }
  filters.addEventListener("input", () => { limit = batchSize; renderCatalogue(); });
  document.querySelectorAll("[data-type], [data-collection]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.type !== undefined) fields.type.value = button.dataset.type;
      else fields.collection.value = button.dataset.collection;
      limit = batchSize;
      renderCatalogue();
    });
  });
  filters.addEventListener("submit", (event) => { event.preventDefault(); renderCatalogue(); });
  filters.addEventListener("reset", () => {
    limit = batchSize;
    queueMicrotask(renderCatalogue);
  });
  more.addEventListener("click", () => {
    const firstNew = limit;
    limit += batchSize;
    renderCatalogue();
    find(".card-body h3 a", find("#catalogue").children[firstNew])?.focus();
  });
  renderCatalogue();
}

function addZoom() {
  const dialog = document.createElement("dialog");
  dialog.setAttribute("aria-label", "Enlarged design preview");
  dialog.innerHTML = `<div class="preview-toolbar"><button class="outline" data-scale="-1">Zoom out</button>
    <button class="outline" data-scale="1">Zoom in</button><button data-close>Close</button></div>
    <div class="zoom-scroll" tabindex="0" aria-label="Scroll enlarged preview"><img alt=""></div>`;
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
  if (!design) {
    detail.innerHTML = '<h1>Design unavailable</h1><a class="back" href="catalogue.html">Browse the catalogue</a>';
  } else {
    document.title = `${design.title} | MK & Sons Studio`;
    find('meta[name="description"]').content = design.description;
    find('meta[property="og:title"]').content = document.title;
    find('meta[property="og:description"]').content = design.description;
    const related = DESIGNS.filter((item) => item !== design)
      .sort((a, b) => Number(b.collection === design.collection) - Number(a.collection === design.collection)).slice(0, 3);
    detail.innerHTML = `<a class="ans-link mk-back" href="catalogue.html">← Catalogue</a>
      <div class="ans-product__grid">
        <div class="ans-product__media preview-frame">
          <div class="preview-toolbar">
            <button class="outline" id="photo-button" aria-pressed="true" type="button">Image preview</button>
            ${design.demoPreview ? '<button class="outline" id="model-button" aria-pressed="false" type="button">3D demo</button>' : ""}
          </div>
          <button type="button" class="zoom-trigger" aria-label="Enlarge design preview">${designImage(design)}</button>
          ${design.demoPreview ? `<div class="canvas-wrap" id="model" hidden>
            <canvas width="600" height="400" tabindex="0" aria-label="Illustrative relief. Drag or use the arrow keys to rotate.">Interactive relief demo.</canvas>
            <div class="preview-toolbar"><button class="outline" data-view="out">− Zoom</button><button class="outline" data-view="in">+ Zoom</button><button class="outline" data-view="reset">Reset view</button></div>
            <p class="preview-note">Illustrative 3D relief. Drag or use arrow keys to rotate.</p>
          </div>` : ""}
        </div>
        <div class="ans-product__info detail-info">
          <p class="ans-eyebrow">${html(design.type)} · ${html(design.collection)}</p>
          <h1 class="ans-product__title">${html(design.title)}</h1><p class="ans-product__lead">${html(design.description)}</p>
          <span class="ans-mono">${html(design.code)}</span> <button class="outline" id="copy" type="button">Copy code</button>
          <p role="status" id="copy-state"></p>
          <dl><dt>Dimensions</dt><dd>${html(design.dimensions || "On request")}</dd><dt>Formats</dt><dd>${html(formatLabel(design))}</dd>
          <dt>Price</dt><dd>${priceLabel(design)}</dd></dl>
          <p>Ask about availability, sizing and compatibility with your CNC software.</p>
          <a href="${html(designChat(design))}" class="button ans-btn ans-btn--wa">Enquire on WhatsApp ↗</a>
        </div>
      </div>
      <section class="ans-section"><header class="ans-head"><p class="ans-eyebrow">Related designs</p><h2>Explore more designs</h2></header><div class="ans-grid">${related.map(card).join("")}</div></section>`;
    find("#copy").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(design.code);
        find("#copy-state").textContent = "Design code copied.";
      } catch {
        find("#copy-state").textContent = `Design code: ${design.code}`;
      }
    });
    addZoom();
    if (design.demoPreview) {
      const frame = find("#model");
      const photo = find(".zoom-trigger", detail);
      const photoButton = find("#photo-button");
      const modelButton = find("#model-button");
      function switchPreview(model) {
        frame.hidden = !model;
        photo.hidden = model;
        modelButton.setAttribute("aria-pressed", String(model));
        photoButton.setAttribute("aria-pressed", String(!model));
      }
      modelButton.addEventListener("click", () => switchPreview(true));
      photoButton.addEventListener("click", () => switchPreview(false));
      setupRelief(frame);
    }
  }
}

const gallery = find("#gallery") || find("#home-gallery");
if (gallery) {
  const examples = [
    { title: "Contour engraving", image: "images/wave.svg", alt: "Illustration of contour lines engraved in wood" },
    { title: "Lattice cutting", image: "images/lattice.svg", alt: "Illustration of a geometric plywood screen" },
    { title: "Relief carving", image: "images/floral.svg", alt: "Illustration of a carved floral panel" },
  ];
  gallery.innerHTML = examples.map((design) => `<article class="ans-card">
    <button type="button" class="zoom-trigger" aria-label="Enlarge ${html(design.title)}">${designImage(design)}</button>
    <div class="ans-card__body"><h3>${html(design.title)}</h3><p>Illustrative preview</p>
    <div class="mk-card-actions"><a class="ans-btn ans-btn--ghost" href="${html(chat(`Hi MK & Sons, I’d like to request a quote for ${design.title.toLowerCase()}.`))}">Request similar work ↗</a></div>
    </div></article>`).join("");
  addZoom();
}

// Draw a small procedural relief as an interactive demonstration. The
// geometry is generated in the browser and contains no production file.
function setupRelief(frame) {
  const canvas = find("canvas", frame);
  const context = canvas.getContext("2d");
  let yaw = -.25;
  let pitch = .85;
  let scale = 1;
  let drag;
  const steps = 35;
  const mesh = Array.from({ length: steps + 1 }, (_, row) =>
    Array.from({ length: steps + 1 }, (_, column) => {
      const x = (column / steps - .5) * 2;
      const y = (row / steps - .5) * 2;
      const radius = Math.hypot(x, y);
      const angle = Math.atan2(y, x);
      const petals = Math.pow((1 + Math.cos(angle * 8 + radius * 2)) / 2, 1.7);
      const height = .02 + .29 * petals * Math.exp(-Math.pow((radius - .55) * 3.8, 2))
        + .16 * Math.exp(-Math.pow(radius * 8, 2));
      return { x, y, height };
    }));

  function draw() {
    if (!context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    const zoom = canvas.width * .30 * scale;
    const points = mesh.map((row) => row.map(({ x, y, height }) => {
      const lateral = x * Math.cos(yaw) - y * Math.sin(yaw);
      const depth = x * Math.sin(yaw) + y * Math.cos(yaw);
      return {
        x: canvas.width * .5 + lateral * zoom,
        y: canvas.height * .53 + (depth * Math.cos(pitch) - height * Math.sin(pitch)) * zoom,
        depth: depth * Math.sin(pitch) + height * Math.cos(pitch),
        height,
      };
    }));
    const faces = [];
    for (let row = 0; row < steps; row += 1) {
      for (let col = 0; col < steps; col += 1) {
        faces.push([points[row][col], points[row][col + 1], points[row + 1][col + 1], points[row + 1][col]]);
      }
    }
    const depth = (face) => face.reduce((sum, point) => sum + point.depth, 0);
    faces.sort((a, b) => depth(a) - depth(b)).forEach((face) => {
      const shade = 31 + face[0].height * 71 + (face[0].height - face[2].height) * 112;
      context.fillStyle = `hsl(38 28% ${shade + 15}%)`;
      context.strokeStyle = context.fillStyle;
      context.beginPath();
      face.forEach((point, index) => {
        if (index === 0) context.moveTo(point.x, point.y);
        else context.lineTo(point.x, point.y);
      });
      context.closePath();
      context.fill();
      context.stroke();
    });
  }

  function rotate(x, y) {
    yaw += x;
    pitch = Math.max(.08, Math.min(1.48, pitch + y));
    draw();
  }
  canvas.addEventListener("pointerdown", (event) => {
    drag = [event.clientX, event.clientY];
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!drag) return;
    rotate((event.clientX - drag[0]) * .012, (event.clientY - drag[1]) * .012);
    drag = [event.clientX, event.clientY];
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(name, () => { drag = null; });
  }
  canvas.addEventListener("keydown", (event) => {
    const direction = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[event.key];
    if (direction) { event.preventDefault(); rotate(...direction); }
  });
  frame.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => {
    if (button.dataset.view === "reset") { yaw = -.25; pitch = .85; scale = 1; }
    else scale = Math.max(.55, Math.min(1.65, scale + (button.dataset.view === "in" ? .15 : -.15)));
    draw();
  }));
  draw();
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
