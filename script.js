const API = "https://api.tcgdex.net/v2/en";
const ASSET = "https://assets.tcgdex.net";
const $ = (id) => document.getElementById(id);
let allCards = [], shownCards = [], page = 1;
let collection = JSON.parse(localStorage.getItem("pcl-collection") || "[]");
let packBusy = false, toastTimer;

function imageUrl(card, quality = "low") {
  if (!card) return "";
  let base = card.image || "";
  // TCGdex normally returns the image base URL without the quality suffix.
  // A few promo/older cards omit it in the list response, so details are fetched later.
  if (!base && card.id?.startsWith("exu-")) {
    base = `${ASSET}/fr/ex/ex10/${card.id.slice(4)}`;
  }
  if (!base) return "";
  return base.endsWith(".png") || base.endsWith(".jpg") || base.endsWith(".webp")
    ? base
    : `${base}/${quality}.png`;
}

function showToast(message) {
  const el = $("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2100);
}

function updateCollectionCount() {
  $("collectionCount").textContent = collection.length;
  $("collectionTotal").textContent = collection.length;
  localStorage.setItem("pcl-collection", JSON.stringify(collection));
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}
function escapeAttr(value = "") { return escapeHtml(value); }

function cardTile(card) {
  const saved = collection.some(c => c.id === card.id);
  const img = imageUrl(card);
  const safeName = escapeHtml(card.name || "Unknown");
  const safeId = escapeAttr(card.id || "");
  return `<article class="card-tile">
    <div class="card-image-wrap">
      ${img
        ? `<img class="card-image" loading="lazy" data-card-id="${safeId}" src="${escapeAttr(img)}" alt="${safeName}" onerror="handleCardImageError(this)">`
        : `<span class="card-placeholder" data-card-placeholder="${safeId}">🃏</span>`}
    </div>
    <div class="card-info">
      <div class="card-name" title="${safeName}">${safeName}</div>
      <div class="card-meta">${safeId || "Pokémon TCG"}</div>
      <div class="tile-actions">
        <button class="save-btn" data-save="${safeId}">${saved ? "✓ Saved" : "+ Collection"}</button>
        <button class="details-btn" data-details="${safeId}">Details</button>
      </div>
    </div>
  </article>`;
}

// If a card's image is missing from the list response, fetch its detail record
// and retry with the image URL returned there.
const imageDetailRequests = new Set();
function handleCardImageError(img) {
  const tile = img.closest(".card-tile");
  if (tile) tile.remove();
}

async function fetchCards(pageNo = 1) {
  const url = `${API}/cards?pagination:page=${pageNo}&pagination:itemsPerPage=80`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`TCGdex error: ${res.status}`);
  return res.json();
}

async function init() {
  try {
    const data = await fetchCards(1);
    allCards = data.filter(c => c.category !== "Energy" && c.image);
    shownCards = [...allCards];
    renderCards(shownCards);
    $("resultCount").textContent = `${allCards.length} cards loaded`;
  } catch (err) {
    $("cardsGrid").innerHTML = `<div class="empty-state">Could not load cards. Please check your connection and refresh.<br><small>${escapeHtml(err.message)}</small></div>`;
    $("resultCount").textContent = "API unavailable";
  }
  updateCollectionCount();
  renderCollection();
}

function renderCards(cards) {
  shownCards = cards;
  $("cardsGrid").innerHTML = cards.length
    ? cards.map(cardTile).join("")
    : `<div class="empty-state">No cards found. Try another search. 🔎</div>`;
}

function normalizeCategory(value = "") {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function filterCards() {
  const query = $("searchInput").value.trim().toLowerCase();
  const category = normalizeCategory($("categoryFilter").value);

  const filtered = allCards.filter(card => {
    const name = String(card.name || "").toLowerCase();
    const id = String(card.id || "").toLowerCase();
    const cardCategory = normalizeCategory(card.category);
    const matchesSearch = !query || name.includes(query) || id.includes(query);
    const matchesCategory = !category || cardCategory === category;
    return matchesSearch && matchesCategory;
  });

  renderCards(filtered);
  $("resultCount").textContent = `${filtered.length} cards found`;
}

async function loadMore() {
  const btn = $("loadMore");
  btn.disabled = true;
  btn.textContent = "Loading...";
  try {
    page++;
    const data = await fetchCards(page);
    if (!data.length) {
      btn.textContent = "That's all for now";
      return;
    }
    const fresh = data.filter(c => !allCards.some(old => old.id === c.id) && c.category !== "Energy" && c.image);
    allCards.push(...fresh);
    filterCards();
    btn.textContent = "Load more cards ↓";
  } catch (e) {
    page--;
    showToast("Couldn't load more cards.");
    btn.textContent = "Try again";
  } finally {
    btn.disabled = false;
  }
}

async function getCard(id) {
  const res = await fetch(`${API}/cards/${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error("Card details unavailable");
  return res.json();
}


async function addToCollection(id) {
  if (collection.some(c => c.id === id)) {
    showToast("Already in your collection!");
    return;
  }
  try {
    const card = await getCard(id);
    collection.unshift({ id: card.id, name: card.name, image: card.image || "" });
    updateCollectionCount();
    filterCards();
    renderCollection();
    showToast(`${card.name} added to your collection!`);
  } catch (e) {
    showToast("Couldn't save this card.");
  }
}

function removeFromCollection(id) {
  collection = collection.filter(c => c.id !== id);
  updateCollectionCount();
  renderCollection();
  filterCards();
  showToast("Card removed from collection.");
}

function renderCollection() {
  $("collectionGrid").innerHTML = collection.length
    ? collection.map(cardTile).join("")
    : `<div class="empty-state">Your binder is waiting! Add cards from Card Explorer or Booster Lab. ✨</div>`;
}

async function openDetails(id) {
  try {
    const card = await getCard(id);
    const img = imageUrl(card, "high");
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.innerHTML = `<div class="modal"><button class="modal-close" aria-label="Close">ü</button>${img
      ? `<img src="${escapeAttr(img)}" alt="${escapeHtml(card.name)}" onerror="this.style.display='none'">`
      : "<div style='font-size:50px'>🄏</div>"}<h3>${escapeHtml(card.name)}</h3><p>${escapeHtml(card.rarity || "Pokémon TCG card")} ³ ${escapeHtml(card.set?.name || "")}</p><p>Illustrator: ${escapeHtml(card.illustrator || "Unknown")}</p><button class="primary-btn" data-modal-save="${escapeAttr(card.id)}">Add to collection</button></div>`;
    document.body.appendChild(backdrop);
    backdrop.addEventListener("click", e => {
      if (e.target === backdrop || e.target.closest(".modal-close")) backdrop.remove();
    });
    backdrop.querySelector("[data-modal-save]").addEventListener("click", () => {
      addToCollection($("data-modal-save"));
      backdrop.remove();
    });
  } catch (e) {
    showToast("Couldn't open card details.");
  }
}

async function openPack() {
  if (packBusy) return;
  packBusy = true;
  const btn = $("openPack");
  btn.disabled = true;
  btn.textContent = "SHUFFLING...";
  $("packStatus").textContent = "The cards are being shuffled...";
  $("packResults").classList.add("hidden");
  try {
    const pulls = [];
    for (let attempt = 0; attempt < 15 && pulls.length < 5; attempt++) {
      const res = await fetch(`${API}/random/card`);
      if (!res.ok) throw new Error("Pack request failed");
      const card = await res.json();
      if (card && card.image) pulls.push(card);
    }
    if (!pulls.length) throw new Error("No cards with artwork were returned.");
    $("packGrid").innerHTML = pulls.map(cardTile).join("");
    $("packSummary").textContent = "5 cards revealed";
    $("packResults").classList.remove("hidden");
    $("packStatus").textContent = "Pack opened! What a pull!";
    $("packResults").scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (e) {
    $("packStatus").textContent = "The pack got stuck. Please try again.";
    showToast("Couldn't open pack. Try again.");
  } finally {
    packBusy = false;
    btn.disabled = false;
    btn.innerHTML = 'OPEN ANOTHER PACK <span>✦</span>';
  }
}

function switchView(name) {
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.view === name));
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  $(`${name}View`).classList.add("active");
  if (name === "collection") renderCollection();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-btn").forEach(b => b.addEventListener("click", () => switchView(b.dataset.view)));
document.querySelectorAll("[data-jump]").forEach(b => b.addEventListener("click", () => switchView(b.dataset.jump)));
$("searchInput").addEventListener("input", filterCards);
$("categoryFilter").addEventListener("change", filterCards);
$("resetFilters").addEventListener("click", () => {
  $("searchInput").value = "";
  $("categoryFilter").value = "";
  filterCards();
});
$("loadMore").addEventListener("click", loadMore);
$("openPack").addEventListener("click", openPack);
document.addEventListener("click", e => {
  const save = e.target.closest("[data-save]");
  const details = e.target.closest("[data-details]");
  const remove = e.target.closest("[data-remove]");
  if (save) {
    if (collection.some(c => c.id === save.dataset.save)) showToast("Already in your collection!");
    else addToCollection(save.dataset.save);
  }
  if (details) openDetails(details.dataset.details);
  if (remove) removeFromCollection(remove.dataset.remove);
});

init();
