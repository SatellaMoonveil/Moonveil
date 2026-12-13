let storiesData = [];
let loadedStoryChapters = {};
let currentUnit = null;
let currentChar = null;
let currentCategory = "All";
let searchQuery = "";
let expandedStoryId = null;

let activeStory = null;
let activeChapterIndex = 0;

// 1. TEMA CLARO / OSCURO
const themeToggle = document.getElementById("themeToggle");
const htmlEl = document.documentElement;

const savedTheme = localStorage.getItem("satella_theme") || "dark";
htmlEl.setAttribute("data-theme", savedTheme);
updateThemeButton(savedTheme);

themeToggle.addEventListener("click", () => {
  const nextTheme = htmlEl.getAttribute("data-theme") === "dark" ? "light" : "dark";
  htmlEl.setAttribute("data-theme", nextTheme);
  localStorage.setItem("satella_theme", nextTheme);
  updateThemeButton(nextTheme);
});

function updateThemeButton(theme) {
  themeToggle.textContent = theme === "dark" ? "☀ Light mode" : "☾ Dark mode";
}

// 2. CARGAR ÍNDICE DE HISTORIAS DESDE stories.json
async function initArchive() {
  try {
    const res = await fetch(`stories.json?v=${Date.now()}`);
    storiesData = await res.json();
    renderLatestUpdate();
    renderArchive();
    checkInitialRoute();
  } catch (err) {
    document.getElementById("archiveList").innerHTML =
      `<p style="color:var(--text-muted); text-align:center;">No stories loaded yet. Check stories.json!</p>`;
  }
}

// Soporta ?story=newcomer-fest (para Google), ?story=newcomer-fest&ep=1 y #newcomer-fest/1
function checkInitialRoute() {
  const params = new URLSearchParams(window.location.search);
  const queryStory = params.get("story");
  const queryEp = params.get("ep");

  if (queryStory && queryEp) {
    const chapIndex = Math.max(0, (parseInt(queryEp, 10) || 1) - 1);
    openReader(queryStory, chapIndex);
    return;
  }

  if (queryStory) {
    const targetStory = storiesData.find((s) => s.id === queryStory);
    if (targetStory) {
      searchQuery = targetStory.title.toLowerCase();
      expandedStoryId = targetStory.id;
      document.getElementById("searchInput").value = targetStory.title;
      document.getElementById("clearSearch").hidden = false;
      document.title = `${targetStory.title} (${targetStory.characters.join(", ")}) — Moonveil Translations`;
      renderArchive();
    }
    return;
  }

  const hash = window.location.hash.replace("#", "");
  if (hash && hash.includes("/")) {
    const [storyId, chapNum] = hash.split("/");
    const chapIndex = parseInt(chapNum, 10) - 1;
    if (storyId && !isNaN(chapIndex) && chapIndex >= 0) {
      openReader(storyId, chapIndex);
    }
  }
}

// 3. TARJETA DE ÚLTIMA ACTUALIZACIÓN
function renderLatestUpdate() {
  const latestStory = storiesData.find((s) => s.isLatest) || storiesData[0];
  const latestCard = document.getElementById("latestCard");
  if (!latestStory || !latestStory.chapters || !latestStory.chapters.length) {
    document.getElementById("latestUpdateSection").hidden = true;
    return;
  }

  const lastChapIndex = latestStory.chapters.length - 1;
  const lastChapTitle = latestStory.chapters[lastChapIndex];

  latestCard.innerHTML = `
    <div class="latest-info">
      <span class="section-label">LATEST UPDATE ✦</span>
      <h3><a href="stories/${latestStory.id}.html" class="story-title-link">${latestStory.title}</a></h3>
      <div class="latest-chapter">${lastChapTitle}</div>
      <div class="latest-chars">Featuring: ${latestStory.characters.join(", ")}</div>
      <button class="latest-link" onclick="openReader('${latestStory.id}', ${lastChapIndex})">
        View latest chapter →
      </button>
    </div>
    ${latestStory.banner ? `<img class="latest-banner" src="${latestStory.banner}" alt="${latestStory.title} English Translation" onerror="this.style.display='none'">` : ""}
  `;
}

// 4. FILTROS DE UNIDAD Y PERSONAJE
const unitButtons = document.querySelectorAll(".unit-btn");
const characterDrawer = document.getElementById("characterDrawer");
const charGrids = document.querySelectorAll(".char-grid");
const charButtons = document.querySelectorAll(".char-btn");
const clearFiltersBtn = document.getElementById("clearFiltersBtn");
const selectedUnitLabel = document.getElementById("selectedUnitLabel");

unitButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const unit = btn.dataset.unit;

    if (currentUnit === unit) {
      resetAllFilters();
      return;
    }

    currentUnit = unit;
    currentChar = null;

    unitButtons.forEach((b) => b.classList.toggle("active", b.dataset.unit === unit));
    charButtons.forEach((b) => b.classList.remove("active"));

    characterDrawer.hidden = false;
    selectedUnitLabel.textContent = `${unit.toUpperCase()} MEMBERS`;
    charGrids.forEach((grid) => {
      grid.hidden = grid.dataset.unitChars !== unit;
    });

    clearFiltersBtn.hidden = false;
    renderArchive();
  });
});

charButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const charName = btn.dataset.char;
    currentChar = currentChar === charName ? null : charName;
    charButtons.forEach((b) => b.classList.toggle("active", b.dataset.char === currentChar));
    renderArchive();
  });
});

clearFiltersBtn.addEventListener("click", resetAllFilters);
document.getElementById("resetHome").addEventListener("click", (e) => {
  e.preventDefault();
  closeReaderPage();
  resetAllFilters();
});

function resetAllFilters() {
  currentUnit = null;
  currentChar = null;
  currentCategory = "All";
  searchQuery = "";
  expandedStoryId = null;
  document.getElementById("searchInput").value = "";
  document.getElementById("clearSearch").hidden = true;
  document.title = "Moonveil Translations — Disney Sparklink Stars English Translations";
  history.replaceState(null, "", window.location.pathname);

  unitButtons.forEach((b) => b.classList.remove("active"));
  charButtons.forEach((b) => b.classList.remove("active"));
  characterDrawer.hidden = true;
  clearFiltersBtn.hidden = true;

  document.querySelectorAll(".pill").forEach((p) => {
    p.classList.toggle("active", p.dataset.category === "All");
  });

  renderArchive();
}

// 5. PÍLDORAS DE CATEGORÍA
document.querySelectorAll(".pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    currentCategory = pill.dataset.category;
    document.querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    renderArchive();
  });
});

// 6. BUSCADOR EN TIEMPO REAL
const searchInput = document.getElementById("searchInput");
const clearSearch = document.getElementById("clearSearch");

searchInput.addEventListener("input", (e) => {
  searchQuery = e.target.value.trim().toLowerCase();
  clearSearch.hidden = !searchQuery;
  renderArchive();
});

clearSearch.addEventListener("click", () => {
  searchInput.value = "";
  searchQuery = "";
  expandedStoryId = null;
  clearSearch.hidden = true;
  renderArchive();
});

// 7. RENDERIZAR LISTA DE HISTORIAS FILTRADAS (PLEGADAS POR DEFECTO)
function renderArchive() {
  const archiveList = document.getElementById("archiveList");
  const storyCount = document.getElementById("storyCount");

  const filtered = storiesData.filter((story) => {
    const matchUnit = !currentUnit || story.unit === currentUnit || (story.units && story.units.includes(currentUnit));
    const matchChar = !currentChar || story.characters.includes(currentChar);
    const matchCat = currentCategory === "All" || story.category === currentCategory;

    const matchSearch =
      !searchQuery ||
      story.title.toLowerCase().includes(searchQuery) ||
      story.unit.toLowerCase().includes(searchQuery) ||
      story.characters.some((c) => c.toLowerCase().includes(searchQuery)) ||
      story.chapters.some((chTitle) => chTitle.toLowerCase().includes(searchQuery));

    return matchUnit && matchChar && matchCat && matchSearch;
  });

  storyCount.textContent = `${filtered.length} ${filtered.length === 1 ? "story" : "stories"}`;

  if (!filtered.length) {
    archiveList.innerHTML = `<div class="card" style="text-align:center; color:var(--text-muted);">No translations match these filters yet ☾</div>`;
    return;
  }

  archiveList.innerHTML = filtered
    .map((story) => {
      const isExpanded = expandedStoryId === story.id;
      const chaptersHTML = story.chapters
        .map(
          (chTitle, idx) => `
          <a href="?story=${story.id}&ep=${idx + 1}" class="chapter-item" style="text-decoration:none;" onclick="event.preventDefault(); openReader('${story.id}', ${idx})">
            <span>${chTitle}</span>
            <span style="color:var(--accent);">Read →</span>
          </a>
        `
        )
        .join("");

      return `
        <article class="story-card">
          <div class="story-summary" onclick="toggleStoryChapters('${story.id}')">
            <div class="story-left">
              ${story.banner ? `<img class="story-thumb" src="${story.banner}" alt="${story.title} (${story.characters.join(", ")}) English Translation" onerror="this.style.display='none'">` : ""}
              <div>
                <div class="story-title">
                  <a href="stories/${story.id}.html" class="story-title-link" onclick="event.stopPropagation()">${story.title}</a>
                </div>
                <div class="story-tag">${story.category} • ${story.unit} • ${story.characters.join(", ")}</div>
              </div>
            </div>
            <span id="arrow-${story.id}" style="color:var(--text-muted); font-weight:700;">${isExpanded ? "▴" : "▾"}</span>
          </div>
          <div class="chapter-list" id="chaps-${story.id}" ${isExpanded ? "" : "hidden"}>
            ${chaptersHTML}
          </div>
        </article>
      `;
    })
    .join("");
}

function toggleStoryChapters(storyId) {
  const el = document.getElementById(`chaps-${storyId}`);
  const arrow = document.getElementById(`arrow-${storyId}`);
  if (!el) return;

  el.hidden = !el.hidden;
  expandedStoryId = el.hidden ? null : storyId;
  if (arrow) {
    arrow.textContent = el.hidden ? "▾" : "▴";
  }
}

// 8. MODAL DE REGLAS
const rulesModal = document.getElementById("rulesModal");
document.getElementById("openRulesBtn").addEventListener("click", () => (rulesModal.hidden = false));
document.getElementById("closeRulesBtn").addEventListener("click", () => (rulesModal.hidden = true));
rulesModal.addEventListener("click", (e) => {
  if (e.target === rulesModal) rulesModal.hidden = true;
});

// 9. LECTOR A PÁGINA COMPLETA
const directoryView = document.getElementById("directoryView");
const readerPageView = document.getElementById("readerPageView");
const readerContent = document.getElementById("readerContent");

async function openReader(storyId, chapterIndex) {
  activeStory = storiesData.find((s) => s.id === storyId);
  if (!activeStory) return;
  activeChapterIndex = chapterIndex;

  directoryView.hidden = true;
  readerPageView.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });

  document.getElementById("readerStoryTitle").textContent = `${activeStory.title} • ${activeStory.unit}`;
  document.getElementById("readerChapterTitle").textContent = activeStory.chapters[chapterIndex] || "Loading...";
  readerContent.innerHTML = `<p style="text-align:center; color:var(--text-muted); padding:30px 0;">Loading chapter... ☾</p>`;

  if (!loadedStoryChapters[storyId]) {
    try {
      const filePath = activeStory.file || `chapters/${storyId}.json`;
      const res = await fetch(`${filePath}?v=${Date.now()}`);
      if (!res.ok) throw new Error("Chapter file not found");
      loadedStoryChapters[storyId] = await res.json();
    } catch (err) {
      readerContent.innerHTML = `<p style="text-align:center; color:var(--text-muted); padding:30px 0;">Could not load chapter file. Check <code>chapters/${storyId}.json</code>!</p>`;
      return;
    }
  }

  renderChapterReader();
}

function closeReaderPage() {
  readerPageView.hidden = true;
  directoryView.hidden = false;
  document.title = "Moonveil Translations — Disney Sparklink Stars English Translations";
  history.replaceState(null, "", window.location.pathname);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderChapterReader() {
  const chaptersArray = loadedStoryChapters[activeStory.id];
  const chapter = chaptersArray[activeChapterIndex];

  if (!chapter) {
    readerContent.innerHTML = `<p style="text-align:center; color:var(--text-muted);">Chapter not added yet.</p>`;
    return;
  }

  history.replaceState(null, "", `?story=${activeStory.id}&ep=${activeChapterIndex + 1}`);
  document.title = `${activeStory.title} — ${chapter.title} | Moonveil Translations`;

  document.getElementById("readerStoryTitle").textContent = `${activeStory.title} • ${activeStory.unit}`;
  document.getElementById("readerChapterTitle").textContent = chapter.title;

  const isFirst = activeChapterIndex === 0;
  const isLast = activeChapterIndex === chaptersArray.length - 1;

  document.getElementById("prevChapterBtn").disabled = isFirst;
  document.getElementById("nextChapterBtn").disabled = isLast;
  document.getElementById("prevChapterBottomBtn").disabled = isFirst;
  document.getElementById("nextChapterBottomBtn").disabled = isLast;

  let sceneHeaderHTML = "";
  if (chapter.location || chapter.time || chapter.image) {
    sceneHeaderHTML = `
      <div class="scene-meta-box">
        ${chapter.time ? `<div class="scene-meta-item">🕒 <strong>Time:</strong> ${chapter.time}</div>` : ""}
        ${chapter.location ? `<div class="scene-meta-item">📍 <strong>Location:</strong> ${chapter.location}</div>` : ""}
        ${chapter.image ? `<img class="scene-cg" src="${chapter.image}" alt="${chapter.title}" onerror="this.style.display='none'">` : ""}
      </div>
    `;
  }

  const linesHTML = chapter.lines
    .map((line) => {
      if (!line.speaker || line.speaker.toLowerCase() === "narration") {
        return `
          <div class="chat-narration">
            ${formatParagraphs(line.en)}
          </div>
        `;
      }

      const speakers = line.speaker
        .split(/\s*(?:&|,|\band\b)\s*/i)
        .filter((s) => s.trim() !== "");

      const isMulti = speakers.length > 1;
      const avatarsHTML = speakers
        .map((sp) => {
          const charFile = sp.toLowerCase().replace(/[^a-z0-9]/g, "");
          const initials = sp.slice(0, 2).toUpperCase();
          return `
            <div class="chat-avatar">
              <img src="img/chars/${charFile}.webp" alt="${sp}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
              <span class="chat-avatar-fallback">${initials}</span>
            </div>
          `;
        })
        .join("");

      return `
        <div class="chat-row">
          <div class="chat-avatar-group ${isMulti ? "multi" : ""}">
            ${avatarsHTML}
          </div>
          <div class="chat-body">
            <div class="chat-speaker">${line.speaker}</div>
            <div class="chat-text">
              ${formatParagraphs(line.en)}
            </div>
          </div>
        </div>
      `;
    })
    .join("");

  readerContent.innerHTML = sceneHeaderHTML + `<div class="chat-stream">${linesHTML}</div>`;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function formatParagraphs(text) {
  return text
    .split("\n")
    .filter((p) => p.trim() !== "")
    .map((p) => `<p>${p}</p>`)
    .join("");
}

function goPrevChapter() {
  if (activeChapterIndex > 0) {
    activeChapterIndex--;
    renderChapterReader();
  }
}

function goNextChapter() {
  const chaptersArray = loadedStoryChapters[activeStory.id] || [];
  if (activeChapterIndex < chaptersArray.length - 1) {
    activeChapterIndex++;
    renderChapterReader();
  }
}

document.getElementById("backToDirBtn").addEventListener("click", closeReaderPage);
document.getElementById("bottomBackBtn").addEventListener("click", closeReaderPage);
document.getElementById("prevChapterBtn").addEventListener("click", goPrevChapter);
document.getElementById("nextChapterBtn").addEventListener("click", goNextChapter);
document.getElementById("prevChapterBottomBtn").addEventListener("click", goPrevChapter);
document.getElementById("nextChapterBottomBtn").addEventListener("click", goNextChapter);

// ARRANCAR
initArchive();
