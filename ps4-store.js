import { db } from "./firebase-config.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const grid = document.querySelector("#games");
const search = document.querySelector("#search");
const category = document.querySelector("#category");
const sort = document.querySelector("#sort");
const count = document.querySelector("#count");
const details = document.querySelector("#details");
const detailContent = document.querySelector("#detailContent");
const back = document.querySelector("#back");
const toast = document.querySelector("#toast");

let games = [];
let visible = [];
let focusIndex = 0;
let lastButtons = [];
let lastStickMove = 0;
let toastTimer;

const el = (tag, cls, txt) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (txt !== undefined) node.textContent = txt;
  return node;
};

function notify(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.style.display = "block";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.style.display = "none"; }, 2200);
}

function getColumns() {
  return Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(" ").length);
}

function focusCard() {
  const cards = [...grid.querySelectorAll(".game")];
  cards.forEach((card, index) => {
    const selected = index === focusIndex;
    card.classList.toggle("selected", selected);
    card.setAttribute("aria-pressed", String(selected));
  });
  const active = cards[focusIndex];
  if (active) {
    active.focus({ preventScroll: true });
    active.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
  }
}

function moveSelection(delta) {
  if (!details.hidden) return;
  const total = grid.querySelectorAll(".game").length;
  if (!total) return;
  const next = Math.max(0, Math.min(total - 1, focusIndex + delta));
  if (next !== focusIndex) {
    focusIndex = next;
    focusCard();
  }
}

function render() {
  const query = search.value.trim().toLowerCase();
  const selectedCategory = category.value;
  visible = games.filter(game =>
    (selectedCategory === "all" || game.category === selectedCategory) &&
    `${game.title || ""} ${game.category || ""} ${game.description || ""} ${game.platform || ""}`.toLowerCase().includes(query)
  );

  if (sort.value === "name") visible.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
  else if (sort.value === "oldest") visible.sort((a, b) => Number(a.createdAt || a.updatedAt || 0) - Number(b.createdAt || b.updatedAt || 0));
  else visible.sort((a, b) => Number(b.createdAt || b.updatedAt || 0) - Number(a.createdAt || a.updatedAt || 0));

  count.textContent = `${visible.length} GAME${visible.length === 1 ? "" : "S"}`;
  grid.replaceChildren();

  if (!visible.length) {
    grid.append(el("div", "message", games.length ? "No games match your search." : "No games have been added to the EXNZ catalogue yet."));
    focusIndex = 0;
    return;
  }

  visible.forEach(game => {
    const card = el("article", "game");
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `Open ${game.title || "game"} details`);

    const cover = el("div", "cover");
    if (game.cover) {
      const image = el("img");
      image.src = game.cover;
      image.alt = `${game.title || "Game"} cover`;
      image.loading = "lazy";
      image.onerror = () => { image.remove(); cover.textContent = "✦"; };
      cover.append(image);
    } else cover.textContent = "✦";

    const body = el("div", "gamebody");
    body.append(
      el("h3", "", game.title || "Untitled game"),
      el("p", "", game.description || "Game details are coming soon."),
      el("div", "meta", `${game.category || "Community"} · ${game.platform || "Various"}`)
    );
    card.append(cover, body);
    card.addEventListener("click", () => showDetails(game));
    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        showDetails(game);
      }
    });
    grid.append(card);
  });

  focusIndex = Math.min(focusIndex, visible.length - 1);
  focusCard();
}

function showDetails(game) {
  details.hidden = false;
  detailContent.replaceChildren();

  const layout = el("div", "detail-layout");
  const image = el("img", "detail-cover");
  image.alt = `${game.title || "Game"} cover`;
  if (game.cover) image.src = game.cover;
  else image.hidden = true;

  const copy = el("div", "detail-copy");
  copy.append(
    el("h2", "", game.title || "Untitled game"),
    el("div", "meta", `${game.category || "Community"} · ${game.platform || "Various"}${game.version ? ` · v${game.version}` : ""}`),
    el("p", "", game.longDescription || game.description || "No description has been added yet.")
  );

  if (Array.isArray(game.screenshots) && game.screenshots.length) {
    copy.append(el("h3", "", "Screenshots"));
    const shots = el("div", "shots");
    game.screenshots.forEach(source => {
      const shot = el("img");
      shot.src = source;
      shot.alt = "Game screenshot";
      shot.loading = "lazy";
      shot.onerror = () => shot.remove();
      shots.append(shot);
    });
    copy.append(shots);
  }

  if (game.externalUrl) {
    const link = el("a", "download", "OPEN AUTHORIZED DOWNLOAD PAGE");
    link.href = game.externalUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    copy.append(link);
  } else copy.append(el("p", "muted", "No download link is available."));

  layout.append(image, copy);
  detailContent.append(layout);
  details.scrollIntoView({ behavior: "smooth", block: "start" });
  back.focus();
}

function closeDetails() {
  if (details.hidden) return;
  details.hidden = true;
  focusCard();
}

back.addEventListener("click", closeDetails);
[search, category, sort].forEach(control => {
  control.addEventListener(control === search ? "input" : "change", () => {
    focusIndex = 0;
    render();
  });
});

// Keyboard controls work as a fallback when the browser does not expose Gamepad API.
window.addEventListener("keydown", event => {
  if (!details.hidden && (event.key === "Escape" || event.key === "Backspace")) {
    event.preventDefault();
    closeDetails();
    return;
  }
  if (details.hidden && ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(event.key)) {
    event.preventDefault();
    const columns = getColumns();
    if (event.key === "ArrowRight") moveSelection(1);
    if (event.key === "ArrowLeft") moveSelection(-1);
    if (event.key === "ArrowDown") moveSelection(columns);
    if (event.key === "ArrowUp") moveSelection(-columns);
  }
});

// Standard PlayStation-style Gamepad API mapping: Cross=0, Circle=1, D-pad=12–15.
function pollController() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const pad = [...pads].find(item => item && item.connected);

  if (pad) {
    const pressed = pad.buttons.map(button => Boolean(button && button.pressed));
    const justPressed = index => Boolean(pressed[index] && !lastButtons[index]);

    if (justPressed(0)) {
      if (!details.hidden) {
        const download = detailContent.querySelector("a.download");
        if (download) download.click();
        else notify("No authorized download page is listed.");
      } else {
        const card = grid.querySelectorAll(".game")[focusIndex];
        if (card) card.click();
      }
    }

    if (justPressed(1)) closeDetails();

    if (details.hidden) {
      if (justPressed(14)) moveSelection(-1);
      if (justPressed(15)) moveSelection(1);
      if (justPressed(12)) moveSelection(-getColumns());
      if (justPressed(13)) moveSelection(getColumns());

      // Left-stick support with a small repeat delay to prevent jumping too quickly.
      const horizontal = pad.axes?.[0] || 0;
      const vertical = pad.axes?.[1] || 0;
      const now = performance.now();
      if (now - lastStickMove > 220) {
        if (horizontal > 0.65) { moveSelection(1); lastStickMove = now; }
        else if (horizontal < -0.65) { moveSelection(-1); lastStickMove = now; }
        else if (vertical > 0.65) { moveSelection(getColumns()); lastStickMove = now; }
        else if (vertical < -0.65) { moveSelection(-getColumns()); lastStickMove = now; }
      }
    }

    lastButtons = pressed;
  } else {
    lastButtons = [];
  }

  requestAnimationFrame(pollController);
}

async function start() {
  try {
    const snapshot = await getDocs(collection(db, "games"));
    games = snapshot.docs.map(document => ({ ...document.data(), id: document.id }));
    [...new Set(games.map(game => game.category).filter(Boolean))].sort().forEach(value => {
      const option = el("option", "", value);
      option.value = value;
      category.append(option);
    });
    render();
    notify("Store ready — use the D-pad or left stick to browse.");
  } catch (error) {
    console.error(error);
    count.textContent = "CATALOGUE UNAVAILABLE";
    grid.replaceChildren(el("div", "message", "Could not load the online catalogue. Check the connection and Firebase read permissions."));
  }
}

requestAnimationFrame(pollController);
start();
