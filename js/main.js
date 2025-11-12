// main.js — robust rendering: unique fallbacks, multiple image field support, safe price handling

document.addEventListener("DOMContentLoaded", () => {
  const cardsRoot = document.getElementById("cards");
  const filterButtons = document.querySelectorAll(".filter");
  const searchInput = document.getElementById("searchInput");
  const selectCategory = document.getElementById("selectCategory");
  const searchBtn = document.getElementById("searchBtn");
  const modalRoot = document.getElementById("modalRoot");
  const footerYear = document.getElementById("year");

  // Set current year
  if (footerYear) footerYear.textContent = new Date().getFullYear();

  // helper: safe HTML escape
  const esc = s => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

  // helper: pick image field from item
  function imageFor(item) {
    return (item.img || item.imageURL || item.imageUrl || item.image || item.photo || item.picture || "").trim();
  }

  // helper: pick price
  function priceFor(item) {
    const p = item.price ?? item.priceEstimate ?? item.cost ?? item.amount;
    const n = Number(p);
    if (!isFinite(n) || n <= 0) return null;
    return n;
  }

  // fallback image generator (unique per item)
  function fallbackFor(item) {
    const seed = encodeURIComponent(item.id || item.name || Math.random().toString(36).slice(2,8));
    return `https://picsum.photos/seed/${seed}/1400/900`;
  }

  // Render destinations list
  function render(list) {
    cardsRoot.innerHTML = "";
    if (!Array.isArray(list) || list.length === 0) {
      cardsRoot.innerHTML = `<p style="grid-column:1/-1;color:var(--muted, #6b7280); text-align: center; padding: 2rem 0;">No destinations found matching your criteria.</p>`;
      return;
    }

    list.forEach((item, idx) => {
      const card = document.createElement("article");
      card.className = "card";
      setTimeout(() => card.classList.add("visible"), 40 * idx);

      const media = document.createElement("div");
      media.className = "card-img";

      const src = imageFor(item);
      const fallback = fallbackFor(item);

      // Robust image set
      if (src) {
        const tester = new Image();
        tester.onload = () => {
          media.style.backgroundImage = `url('${src.replace(/'/g,"\\'")}')`;
        };
        tester.onerror = () => {
          media.style.backgroundImage = `url('${fallback}')`;
        };
        tester.src = src;
      } else {
        media.style.backgroundImage = `url('${fallback}')`;
      }

      const body = document.createElement("div");
      body.className = "card-body";

      const priceNum = priceFor(item);
      const priceText = priceNum ? `Top From ₹${priceNum.toLocaleString("en-IN")}` : `Contact for price`;

      body.innerHTML = `
        <h3 class="card-title">${esc(item.name || "Untitled")}</h3>
        <p class="card-sub">${esc(item.short || item.shortDescription || item.description || "")}</p>
        <div class="card-meta">
          <span>${(item.tags && Array.isArray(item.tags) && item.tags.includes("popular")) ? "Popular" : "Top"}</span>
          <span><strong>${esc(priceText)}</strong></span>
        </div>
        <div class="card-actions">
          <button class="btn primary small view" data-id="${esc(item.id || item.name || "")}">View</button>
          <button class="btn small ghost book" data-id="${esc(item.id || item.name || "")}">Book</button>
        </div>
      `;

      card.appendChild(media);
      card.appendChild(body);
      cardsRoot.appendChild(card);
    });
  }

  // initial render
  if (typeof destinations === "undefined" || !Array.isArray(destinations)) {
    cardsRoot.innerHTML = `<p style="grid-column:1/-1;color:var(--muted, #6b7280);">No destination data found. Make sure js/data.js defines a <code>destinations</code> array.</p>`;
  } else {
    render(destinations);
  }

  // Filter controls
  filterButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      filterButtons.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      const key = btn.dataset.filter;
      if(searchInput) searchInput.value = "";
      if(selectCategory) selectCategory.value = key;
      doSearch(key);
    });
  });

  function doSearch(categoryFilter = "all") {
    const q = (searchInput?.value || "").trim().toLowerCase();
    const cat = (categoryFilter === "all" ? selectCategory?.value || "all" : categoryFilter).toLowerCase();

    let results = destinations.slice();

    if (cat !== "all") {
      results = results.filter(d => (d.category||"").toLowerCase() === cat);
    }

    filterButtons.forEach(b => b.classList.remove("active"));
    const activeBtn = document.querySelector(`.filter[data-filter="${cat}"]`);
    if(activeBtn) activeBtn.classList.add("active");

    if (q) {
      results = results.filter(d => (
        ((d.name || "") + " " + (d.short || d.shortDescription || "") + " " + (d.category || ""))
      ).toLowerCase().includes(q));
    }
    render(results);
  }

  if (searchBtn) searchBtn.addEventListener("click", () => doSearch());
  if (selectCategory) selectCategory.addEventListener("change", () => doSearch());
  if (searchInput) searchInput.addEventListener("keydown", e => { if (e.key === "Enter") doSearch(); });

  // Card click handling
  cardsRoot.addEventListener("click", (e) => {
    const view = e.target.closest(".view");
    const book = e.target.closest(".book");
    if (view) {
      const id = view.dataset.id;
      const item = destinations.find(d => (d.id || d.name) == id);
      if (item) openModal(item);
    } else if (book) {
      const id = book.dataset.id;
      const item = destinations.find(d => (d.id || d.name) == id);
      if (item) mockBook(item);
    }
  });

  // Modal open / close (with proper keyboard cleanup)
  function openModal(item) {
    if (!modalRoot) return;
    const modal = document.createElement("div");
    modal.className = "modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", item.name || "Details");

    const img = imageFor(item) || fallbackFor(item);
    const priceNum = priceFor(item);
    const priceText = priceNum ? `₹${priceNum.toLocaleString("en-IN")}` : "Contact for price";

    modal.innerHTML = `
      <div class="modal-card" role="document" aria-label="${esc(item.name)}">
        <div style="padding:8px 12px;display:flex;justify-content:flex-end">
          <button class="close-x" aria-label="Close">&times;</button>
        </div>
        <div class="modal-media" style="background-image:url('${(img).replace(/'/g,"\\'")}');height:360px;background-size:cover;background-position:center"></div>
        <div class="modal-body" style="padding:1rem 1.25rem">
          <h3 style="margin:0 0 .4rem">${esc(item.name)}</h3>
          <p style="margin:0 0 .6rem;color:var(--muted)">${esc(item.short || item.longDescription || "")}</p>
          <p style="margin:0 0 1rem"><strong>Price:</strong> ${esc(priceText)}</p>
          <div style="display:flex;gap:.6rem">
            <button class="btn primary confirm-book">Mock Book</button>
            <button class="btn ghost close-modal">Close</button>
          </div>
        </div>
      </div>
    `;

    // store a reference to the esc handler so it can be removed
    function onEsc(ev){
        if (ev.key === "Escape") { closeModal(modal); }
    }
    modal._onEsc = onEsc;

    modalRoot.appendChild(modal);
    document.body.style.overflow = "hidden";
    modalRoot.setAttribute("aria-hidden", "false");

    modal.querySelector(".close-x").addEventListener("click", () => closeModal(modal));
    modal.querySelector(".close-modal").addEventListener("click", () => closeModal(modal));
    modal.querySelector(".confirm-book").addEventListener("click", () => { alert(`Booking ${item.name} finished (mock).`); closeModal(modal); });
    modal.addEventListener("click", (ev) => { if (ev.target === modal) closeModal(modal); });

    document.addEventListener("keydown", onEsc);
  }

  function closeModal(modalEl) {
    if (!modalEl) return;
    // remove keyboard listener if present
    if (modalEl._onEsc) document.removeEventListener("keydown", modalEl._onEsc);
    modalEl.remove();
    document.body.style.overflow = "";
    if (modalRoot) modalRoot.setAttribute("aria-hidden", "true");
  }

  function mockBook(item) {
    if (!item) { alert("No item selected"); return; }
    const priceNum = priceFor(item);
    const priceText = priceNum ? `₹${priceNum.toLocaleString("en-IN")}` : "Contact for price";
    if (confirm(`Mock book ${item.name} — ${priceText}?`)) {
      alert(`Trip to ${item.name} booked (mock).`);
    }
  }

  // Expose render method for debugging
  window.renderDestinations = render;

  // Logo fallback: ensure header logo displays local asset if remote fails
  (function () {
    const logo = document.getElementById("siteLogo");
    if (!logo) return;
    const localPath = "./assets/images/logo-search-grid-2x.png";
    // if logo errors, switch to local asset
    logo.addEventListener("error", () => {
      if (!logo.src.includes("logo-search-grid-2x.png")) {
        logo.src = localPath;
      }
    });
    // defensive tester
    const tester = new Image();
    tester.onload = () => { /* ok */ };
    tester.onerror = () => { logo.src = localPath; };
    tester.src = logo.src || localPath;
  })();

});
