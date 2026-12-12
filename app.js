let allStories = [];
let selectedUnit = null;
let selectedChar = null;
let selectedCategory = "All";
let searchQuery = "";
let viewMode = "compare"; // "compare" o "en-only"
let activeStory = null;
let activeChapterIndex = 0;

// Elementos del DOM
const htmlEl = document.documentElement;
const themeToggle = document.getElementById("themeToggle");
const searchInput = document.getElementById("searchInput");
const clearSearch = document.getElementById("clearSearch");
const unitButtons = document.querySelectorAll(".unit-btn");
const characterDrawer = document.getElementById("characterDrawer");
const charGrids = document.querySelectorAll(".char-grid");
const selectedUnitLabel = document.getElementById("selectedUnitLabel");
const charButtons = document.querySelectorAll(".char-btn");
const clearFiltersBtn = document.getElementById("clearFiltersBtn");
const categoryButtons = document.querySelectorAll(".pill");
const archiveList = document.getElementById("archiveList");
const storyCount = document.getElementById("storyCount");
const latestCard = document.getElementById("latestCard");

// Modales
const rulesModal = document.getElementById("rulesModal");
const openRulesBtn = document.getElementById("openRulesBtn");
const closeRulesBtn = document.getElementById("closeRulesBtn");
const readerModal = document.getElementById("readerModal");
const closeReaderBtn = document.getElementById("closeReaderBtn");
const readerStoryTitle = document.getElementById("readerStoryTitle");
const readerChapterTitle = document.getElementById("readerChapterTitle");
const readerContent = document.getElementById("readerContent");
const modeButtons = document.querySelectorAll(".mode-btn");
const prevChapterBtn = document.getElementById("prevChapterBtn");
const nextChapterBtn = document.getElementById("nextChapterBtn");

// 1. TEMA CLARO / OSCURO
const savedTheme = localStorage.getItem("satella-theme") || "dark";
setTheme(savedTheme);

function setTheme(theme) {
  htmlEl.setAttribute("data-theme", theme);
  localStorage.setItem("satella-theme", theme);
  themeToggle.textContent = theme === "dark" ? "☀ Light mode" : "☾ Dark mode";
}

themeToggle.addEventListener("click", () => {
  const current = htmlEl.getAttribute("data-theme");
  setTheme(current === "dark" ? "light" : "dark");
});

// 2. CARGAR HISTORIAS DESDE stories.json
async function loadStories() {
  try {
    const res = await fetch("stories.json");
    allStories = await res.json();
    renderLatestUpdate();
    renderArchive();
  } catch (err) {
    archiveList.innerHTML = `<div class="card"><p>No stories found yet. Add your first story in <code>stories.json</code>!</p></div>`;
  }
}

// 3. TARJETA DE ÚLTIMA ACTUALIZACIÓN
function renderLatestUpdate() {
  const latest = allStories.find(s => s.isLatest) || allStories[0];
  if (!latest) return;

  const latestChapIdx = latest.chapters.length - 1;
  const latestChap = latest.chapters[latestChapIdx];

  latestCard.innerHTML = `
    <div class="latest-info">
      <span class="section-label">LATEST UPDATE ✦</span>
      <h3>${latest.title}</h3>
      <div class="latest-chapter">${latestChap.title}</div>
      <div class="latest-chars">Featuring: ${latest.characters.join(", ")}</div>
      <button class="latest-link" id="openLatestBtn">View latest chapter →</button>
    </div>
    <img class="latest-banner" src="${latest.banner}" alt="${latest.title}" onerror="this.style.display='none'" />
  `;

  document.getElementById("openLatestBtn").addEventListener("click", () => {
    openReader(latest, latestChapIdx);
  });
}

// 4. FILTROS POR UNIDAD Y PERSONAJE
unitButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    const unit = btn.dataset.unit;
    if (selectedUnit === unit) {
      selectedUnit = null;
      selectedChar = null;
    } else {
      selectedUnit = unit;
      selectedChar = null;
    }
    updateFilterUI();
    renderArchive();
  });
});

charButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    const char = btn.dataset.char;
    selectedChar = selectedChar === char ? null : char;
    updateFilterUI();
    renderArchive();
  });
});

clearFiltersBtn.addEventListener("click", () => {
  selectedUnit = null;
  selectedChar = null;
  selectedCategory = "All";
  searchQuery = "";
  searchInput.value = "";
  clearSearch.hidden = true;
  updateFilterUI();
  renderArchive();
});

function updateFilterUI() {
  unitButtons.forEach(b => b.classList.toggle("active", b.dataset.unit === selectedUnit));
  charButtons.forEach(b => b.classList.toggle("active", b.dataset.char === selectedChar));
  categoryButtons.forEach(b => b.classList.toggle("active", b.dataset.category === selectedCategory));

  if (selectedUnit) {
    characterDrawer.hidden = false;
    selectedUnitLabel.textContent = `${selectedUnit.toUpperCase()} MEMBERS`;
    charGrids.forEach(grid => {
      grid.hidden = grid.dataset.unitChars !== selectedUnit;
    });
  } else {
    characterDrawer.hidden = true;
  }

  clearFiltersBtn.hidden = !(selectedUnit || selectedChar || selectedCategory !== "All" || searchQuery);
}

// 5. BUSCADOR Y CATEGORÍAS
searchInput.addEventListener("input", e => {
  searchQuery = e.target.value.trim().toLowerCase();
  clearSearch.hidden = !searchQuery;
  updateFilterUI();
  renderArchive();
});

clearSearch.addEventListener("click", () => {
  searchQuery = "";
  searchInput.value = "";
  clearSearch.hidden = true;
  updateFilterUI();
  renderArchive();
});

categoryButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    selectedCategory = btn.dataset.category;
    updateFilterUI();
    renderArchive();
  });
});

// 6. PINTAR LISTA DE HISTORIAS
function renderArchive() {
  const filtered = allStories.filter(story => {
    const matchCategory = selectedCategory === "All" || story.category === selectedCategory;
    const matchUnit = !selectedUnit || story.units.includes(selectedUnit);
    const matchChar = !selectedChar || story.characters.includes(selectedChar);
    const matchSearch =
      !searchQuery ||
      story.title.toLowerCase().includes(searchQuery) ||
      story.characters.some(c => c.toLowerCase().includes(searchQuery)) ||
      story.units.some(u => u.toLowerCase().includes(searchQuery));

    return matchCategory && matchUnit && matchChar && matchSearch;
  });

  storyCount.textContent = `${filtered.length} ${filtered.length === 1 ? "story" : "stories"}`;

  if (filtered.length === 0) {
    archiveList.innerHTML = `<div class="card"><p>No translations match your current filters.</p></div>`;
    return;
  }

  archiveList.innerHTML = "";
  filtered.forEach(story => {
    const card = document.createElement("div");
    card.className = "story-card";

    const chaptersHTML = story.chapters
      .map((chap, idx) => `<button class="chapter-item" data-idx="${idx}"><span>${chap.title}</span><span>Read →</span></button>`)
      .join("");

    card.innerHTML = `
      <div class="story-summary">
        <div class="story-left">
          <img class="story-thumb" src="${story.banner}" alt="${story.title}" onerror="this.style.display='none'" />
          <div>
            <div class="story-title">${story.title}</div>
            <div class="story-tag">${story.category} • ${story.units.join(", ")}</div>
          </div>
        </div>
        <span class="chevron">▾</span>
      </div>
      <div class="chapter-list" hidden>
        ${chaptersHTML}
      </div>
    `;

    const summary = card.querySelector(".story-summary");
    const chapList = card.querySelector(".chapter-list");
    const chevron = card.querySelector(".chevron");

    summary.addEventListener("click", () => {
      const isHidden = chapList.hidden;
      chapList.hidden = !isHidden;
      chevron.textContent = isHidden ? "▴" : "▾";
    });

    card.querySelectorAll(".chapter-item").forEach(btn => {
      btn.addEventListener("click", () => {
        openReader(story, Number(btn.dataset.idx));
      });
    });

    archiveList.appendChild(card);
  });
}

// 7. LECTOR Y COMPARADOR DE TRADUCCIONES
function openReader(story, chapterIdx) {
  activeStory = story;
  activeChapterIndex = chapterIdx;
  renderReader();
  readerModal.hidden = false;
}

function renderReader() {
  const chapter = activeStory.chapters[activeChapterIndex];
  readerStoryTitle.textContent = activeStory.title;
  readerChapterTitle.textContent = chapter.title;

  prevChapterBtn.disabled = activeChapterIndex === 0;
  nextChapterBtn.disabled = activeChapterIndex === activeStory.chapters.length - 1;

  readerContent.innerHTML = chapter.lines
    .map(line => {
      if (viewMode === "en-only") {
        return `
          <div class="dialogue-row">
            <div class="speaker-name">${line.speaker}</div>
            <div class="dialogue-cols single-col">
              <div class="col-en">${line.en}</div>
            </div>
          </div>
        `;
      }
      return `
        <div class="dialogue-row">
          <div class="speaker-name">${line.speaker}</div>
          <div class="dialogue-cols">
            <div class="col-jp">${line.jp}</div>
            <div class="col-en">${line.en}</div>
          </div>
        </div>
      `;
    })
    .join("");

  readerContent.scrollTop = 0;
}

modeButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    viewMode = btn.dataset.mode;
    modeButtons.forEach(b => b.classList.toggle("active", b.dataset.mode === viewMode));
    renderReader();
  });
});

prevChapterBtn.addEventListener("click", () => {
  if (activeChapterIndex > 0) {
    activeChapterIndex--;
    renderReader();
  }
});

nextChapterBtn.addEventListener("click", () => {
  if (activeChapterIndex < activeStory.chapters.length - 1) {
    activeChapterIndex++;
    renderReader();
  }
});

// Controles de cierre de modales
openRulesBtn.addEventListener("click", () => (rulesModal.hidden = false));
closeRulesBtn.addEventListener("click", () => (rulesModal.hidden = true));
closeReaderBtn.addEventListener("click", () => (readerModal.hidden = true));

[rulesModal, readerModal].forEach(modal => {
  modal.addEventListener("click", e => {
    if (e.target === modal) modal.hidden = true;
  });
});

loadStories();
