(() => {
  "use strict";

  const ALL_HOBBIES = Array.isArray(window.HOBBIES_DATA) ? window.HOBBIES_DATA : [];
  const BY_ID = new Map(ALL_HOBBIES.map((h) => [h.id, h]));

  const PAGE_SIZE_GRID = 48;
  const PAGE_SIZE_TABLE = 100;
  const STORAGE_KEY = "hobby_atlas_personal_v1";

  const RANK_DEFS = [
    { key: "S", letter: "S", short: "🔥 S", label: "Must Try", full: "🔥 S · Must Try", order: 0 },
    { key: "A", letter: "A", short: "⭐ A", label: "Really Want To", full: "⭐ A · Really Want To", order: 1 },
    { key: "B", letter: "B", short: "💡 B", label: "Maybe Someday", full: "💡 B · Maybe Someday", order: 2 },
    { key: "C", letter: "C", short: "👀 C", label: "Mild Curiosity", full: "👀 C · Mild Curiosity", order: 3 },
    { key: "done", letter: "✓", short: "✅ Tried", label: "Already Tried", full: "✅ Already Tried", order: 4 },
  ];
  const RANK_BY_KEY = Object.fromEntries(RANK_DEFS.map((r) => [r.key, r]));
  const RANK_SORT_ORDER = { S: 0, A: 1, B: 2, C: 3, done: 4, null: 5, archived: 6 };

  const CATEGORY_VISUALS = {
    "Visual Arts & Fine Craft": { icon: "🎨", grad: "linear-gradient(135deg,#b45309,#dc2626)" },
    "Fiber, Textile & Fashion Arts": { icon: "🧵", grad: "linear-gradient(135deg,#9d174d,#7c3aed)" },
    "Music, Audio & Performing Arts": { icon: "🎵", grad: "linear-gradient(135deg,#4f46e5,#0ea5e9)" },
    "Literature, Language & Expression": { icon: "✒️", grad: "linear-gradient(135deg,#334155,#6366f1)" },
    "Outdoor & Wilderness Adventure": { icon: "⛰️", grad: "linear-gradient(135deg,#065f46,#0d9488)" },
    "Sports, Athletics & Martial Arts": { icon: "🏅", grad: "linear-gradient(135deg,#0369a1,#2563eb)" },
    "Animals, Aquatics & Nature": { icon: "🌿", grad: "linear-gradient(135deg,#15803d,#059669)" },
    "Food, Culinary & Beverage Arts": { icon: "🍳", grad: "linear-gradient(135deg,#c2410c,#d97706)" },
    "Tabletop, Board & Mind Games": { icon: "♟️", grad: "linear-gradient(135deg,#4338ca,#7c3aed)" },
    "Video Gaming & Digital Subcultures": { icon: "🕹️", grad: "linear-gradient(135deg,#6d28d9,#db2777)" },
    "Science, Amateur Astronomy & Discovery": { icon: "🔭", grad: "linear-gradient(135deg,#1e3a8a,#0284c7)" },
    "Technology, Electronics & Making": { icon: "🔧", grad: "linear-gradient(135deg,#0f766e,#1d4ed8)" },
    "Collecting & Curating": { icon: "🪙", grad: "linear-gradient(135deg,#92400e,#b45309)" },
    "Models, Miniatures & Scale Craft": { icon: "🧩", grad: "linear-gradient(135deg,#0f766e,#0891b2)" },
    "Vehicles, Transport & Mechanical": { icon: "🚂", grad: "linear-gradient(135deg,#374151,#b91c1c)" },
    "History, Travel, Culture & Quirky Subcultures": { icon: "🧭", grad: "linear-gradient(135deg,#7c2d12,#9a3412)" },
  };

  const COST_ORDER = { Free: 0, Low: 1, Medium: 2, High: 3 };
  const TIER_ORDER = {
    "Core Everyday Hobby": 0,
    "Distinct Sub-Discipline": 1,
    "Micro-Niche & Fandom": 2,
  };

  const state = {
    search: "",
    tier: "",
    category: "",
    setting: "",
    cost: "",
    personal: "active", // active | unrated | rated | S | A | B | C | done | archived | all
    sort: "tier",
    videoOnly: false,
    view: "grid",
    gridLimit: PAGE_SIZE_GRID,
    tableLimit: PAGE_SIZE_TABLE,
    filtered: [...ALL_HOBBIES],
    personalMap: loadPersonalMap(), // { [hobbyId]: 'S'|'A'|'B'|'C'|'done'|'archived' }
    activeModalId: null,
    lastUndo: null,
    toastTimer: null,
  };

  const els = {
    statTotal: document.getElementById("statTotal"),
    statPhotos: document.getElementById("statPhotos"),
    statVideos: document.getElementById("statVideos"),
    statCategories: document.getElementById("statCategories"),
    countCore: document.getElementById("countCore"),
    countSub: document.getElementById("countSub"),
    countNiche: document.getElementById("countNiche"),
    tierCards: document.querySelectorAll(".tier-card"),
    searchInput: document.getElementById("searchInput"),
    clearSearchBtn: document.getElementById("clearSearchBtn"),
    tierFilter: document.getElementById("tierFilter"),
    categoryFilter: document.getElementById("categoryFilter"),
    settingFilter: document.getElementById("settingFilter"),
    costFilter: document.getElementById("costFilter"),
    personalFilter: document.getElementById("personalFilter"),
    sortFilter: document.getElementById("sortFilter"),
    videoOnlyToggle: document.getElementById("videoOnlyToggle"),
    archivedQuickBtn: document.getElementById("archivedQuickBtn"),
    archivedCount: document.getElementById("archivedCount"),
    myTierCount: document.getElementById("myTierCount"),
    resetFiltersBtn: document.getElementById("resetFiltersBtn"),
    emptyResetBtn: document.getElementById("emptyResetBtn"),
    resultsCount: document.getElementById("resultsCount"),
    activeFilterPills: document.getElementById("activeFilterPills"),
    viewBtns: document.querySelectorAll(".view-btn"),
    gridView: document.getElementById("gridView"),
    tierListView: document.getElementById("tierListView"),
    treeView: document.getElementById("treeView"),
    tableView: document.getElementById("tableView"),
    insightsView: document.getElementById("insightsView"),
    emptyState: document.getElementById("emptyState"),
    hobbyGrid: document.getElementById("hobbyGrid"),
    loadMoreWrap: document.getElementById("loadMoreWrap"),
    loadMoreBtn: document.getElementById("loadMoreBtn"),
    loadMoreHint: document.getElementById("loadMoreHint"),
    tierListSummary: document.getElementById("tierListSummary"),
    tierBoard: document.getElementById("tierBoard"),
    archivedDrawer: document.getElementById("archivedDrawer"),
    drawerArchivedCount: document.getElementById("drawerArchivedCount"),
    archivedGrid: document.getElementById("archivedGrid"),
    restoreAllArchivedBtn: document.getElementById("restoreAllArchivedBtn"),
    exportMyListBtn: document.getElementById("exportMyListBtn"),
    shareMyListBtn: document.getElementById("shareMyListBtn"),
    importMyListInput: document.getElementById("importMyListInput"),
    clearMyListBtn: document.getElementById("clearMyListBtn"),
    taxonomyTree: document.getElementById("taxonomyTree"),
    expandAllTree: document.getElementById("expandAllTree"),
    collapseAllTree: document.getElementById("collapseAllTree"),
    tableBody: document.getElementById("tableBody"),
    tableLoadMoreWrap: document.getElementById("tableLoadMoreWrap"),
    tableLoadMoreBtn: document.getElementById("tableLoadMoreBtn"),
    insightsContent: document.getElementById("insightsContent"),
    detailModal: document.getElementById("detailModal"),
    modalBody: document.getElementById("modalBody"),
    modalClose: document.getElementById("modalClose"),
    modalPrev: document.getElementById("modalPrev"),
    modalNext: document.getElementById("modalNext"),
    modalArchiveBtn: document.getElementById("modalArchiveBtn"),
    randomBtn: document.getElementById("randomBtn"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    printBtn: document.getElementById("printBtn"),
    themeToggle: document.getElementById("themeToggle"),
    undoToast: document.getElementById("undoToast"),
    undoToastText: document.getElementById("undoToastText"),
    undoToastBtn: document.getElementById("undoToastBtn"),
    undoToastClose: document.getElementById("undoToastClose"),
  };

  function loadPersonalMap() {
    const valid = new Set(["S", "A", "B", "C", "done", "archived"]);
    const map = {};
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          Object.entries(parsed).forEach(([k, v]) => {
            if (valid.has(v)) map[k] = v;
          });
        }
      } else {
        // Migrate any legacy favorites cleanly into A-Tier
        const legacy = localStorage.getItem("hobby_atlas_favorites");
        if (legacy) {
          const arr = JSON.parse(legacy);
          if (Array.isArray(arr)) {
            arr.forEach((id) => {
              if (typeof id === "string") map[id] = "A";
            });
          }
        }
      }
    } catch {
      // Ignore storage errors
    }
    return map;
  }

  function savePersonalMap() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.personalMap));
    } catch {
      // Ignore storage quota errors
    }
    updatePersonalBadges();
  }

  function getStatus(id) {
    return state.personalMap[id] || null;
  }

  function countPersonalStats() {
    let rated = 0;
    let archived = 0;
    const byRank = { S: 0, A: 0, B: 0, C: 0, done: 0, archived: 0 };
    Object.entries(state.personalMap).forEach(([id, v]) => {
      if (!BY_ID.has(id)) return;
      if (v === "archived") {
        archived++;
        byRank.archived++;
      } else if (byRank[v] !== undefined) {
        rated++;
        byRank[v]++;
      }
    });
    return { rated, archived, byRank };
  }

  function updatePersonalBadges() {
    const { rated, archived } = countPersonalStats();
    els.myTierCount.textContent = String(rated);
    els.archivedCount.textContent = String(archived);
    if (els.drawerArchivedCount) els.drawerArchivedCount.textContent = String(archived);
  }

  function showToast(message, undoFn) {
    state.lastUndo = undoFn || null;
    els.undoToastText.textContent = message;
    els.undoToastBtn.classList.toggle("hidden", !undoFn);
    els.undoToast.classList.remove("hidden");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      els.undoToast.classList.add("hidden");
      state.lastUndo = null;
    }, 4500);
  }

  function setHobbyStatus(id, nextStatus, { toggleIfSame = true, toast = true } = {}) {
    const h = BY_ID.get(id);
    if (!h) return;
    const prev = getStatus(id);
    const resolved = toggleIfSame && prev === nextStatus ? null : nextStatus;

    if (resolved === null) delete state.personalMap[id];
    else state.personalMap[id] = resolved;

    savePersonalMap();

    if (toast && prev !== resolved) {
      let msg = "";
      if (resolved === "archived") msg = `Archived “${h.name}” (hidden from active list)`;
      else if (resolved === null) msg = prev === "archived" ? `Restored “${h.name}”` : `Cleared tier for “${h.name}”`;
      else msg = `Moved “${h.name}” to ${RANK_BY_KEY[resolved]?.full || resolved}`;

      showToast(msg, () => {
        if (prev === null) delete state.personalMap[id];
        else state.personalMap[id] = prev;
        savePersonalMap();
        applyFilters(false);
        if (state.activeModalId === id) openModal(id);
      });
    }

    // Fast zero-flicker in-place card update when in Gallery and card remains visible in current filter/sort
    const stillMatches = matchesPersonalFilter(h);
    const canPatchInPlace =
      state.view === "grid" &&
      stillMatches &&
      state.sort !== "myrank" &&
      els.hobbyGrid.querySelector(`.hobby-card[data-id="${CSS.escape(id)}"]`);

    if (canPatchInPlace) {
      const card = els.hobbyGrid.querySelector(`.hobby-card[data-id="${CSS.escape(id)}"]`);
      const badges = card.querySelector(".card-media-badges");
      if (badges) {
        const oldPill = badges.querySelector(".my-rank-pill");
        if (oldPill) oldPill.remove();
        if (resolved) badges.insertAdjacentHTML("beforeend", statusPillMarkup(resolved));
      }
      const isArch = resolved === "archived";
      const archIcon = card.querySelector(".archive-icon-btn");
      if (archIcon) {
        archIcon.classList.toggle("is-archived", isArch);
        archIcon.textContent = isArch ? "↺" : "🗄️";
      }
      card.querySelectorAll(".triage-btn").forEach((b) => {
        const s = b.dataset.status;
        const active = resolved === s;
        b.className = `triage-btn${s === "archived" ? " triage-archive" : ""}${active ? ` active-${s}` : ""}`;
        if (s === "archived") b.textContent = isArch ? "↺" : "✕";
      });
      syncFilterUI();
    } else {
      applyFilters(false);
    }

    if (state.activeModalId === id) {
      updateModalTriageUI(id);
    }
  }

  function escHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function tierBadgeClass(tier) {
    if (tier === "Core Everyday Hobby") return "badge-core";
    if (tier === "Distinct Sub-Discipline") return "badge-sub";
    return "badge-niche";
  }

  function tierShortLabel(tier) {
    if (tier === "Core Everyday Hobby") return "Core";
    if (tier === "Distinct Sub-Discipline") return "Sub-Discipline";
    return "Micro-Niche";
  }

  function statusPillMarkup(status) {
    if (!status) return "";
    if (status === "archived") return `<span class="my-rank-pill rank-archived">🗄️ Archived</span>`;
    const def = RANK_BY_KEY[status];
    if (!def) return "";
    return `<span class="my-rank-pill rank-${status}">${def.short}</span>`;
  }

  function catVisual(category) {
    return CATEGORY_VISUALS[category] || { icon: "✦", grad: "linear-gradient(135deg,#475569,#1e293b)" };
  }

  function initTheme() {
    let saved = "light";
    try {
      saved = localStorage.getItem("hobby_atlas_theme") || "light";
    } catch {}
    applyTheme(saved);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    els.themeToggle.textContent = theme === "dark" ? "☀️" : "🌙";
    try {
      localStorage.setItem("hobby_atlas_theme", theme);
    } catch {}
  }

  function populateStatsAndDropdowns() {
    const total = ALL_HOBBIES.length;
    const photos = ALL_HOBBIES.filter((h) => Boolean(h.photo)).length;
    const videos = ALL_HOBBIES.filter((h) => Boolean(h.commonsVideo)).length;
    const categories = [...new Set(ALL_HOBBIES.map((h) => h.category))].sort();

    const coreN = ALL_HOBBIES.filter((h) => h.tier === "Core Everyday Hobby").length;
    const subN = ALL_HOBBIES.filter((h) => h.tier === "Distinct Sub-Discipline").length;
    const nicheN = ALL_HOBBIES.filter((h) => h.tier === "Micro-Niche & Fandom").length;

    els.statTotal.textContent = total.toLocaleString();
    els.statPhotos.textContent = photos.toLocaleString();
    els.statVideos.textContent = videos.toLocaleString();
    els.statCategories.textContent = String(categories.length);

    els.countCore.textContent = coreN.toLocaleString();
    els.countSub.textContent = subN.toLocaleString();
    els.countNiche.textContent = nicheN.toLocaleString();

    updatePersonalBadges();

    const catCounts = {};
    ALL_HOBBIES.forEach((h) => {
      catCounts[h.category] = (catCounts[h.category] || 0) + 1;
    });
    const frag = document.createDocumentFragment();
    categories.forEach((cat) => {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = `${catVisual(cat).icon} ${cat} (${catCounts[cat]})`;
      frag.appendChild(opt);
    });
    els.categoryFilter.appendChild(frag);
  }

  function matchesPersonalFilter(h) {
    const st = getStatus(h.id);
    const p = state.personal;
    if (p === "active") return st !== "archived";
    if (p === "unrated") return st === null;
    if (p === "rated") return st !== null && st !== "archived";
    if (p === "archived") return st === "archived";
    if (p === "all") return true;
    return st === p;
  }

  function applyFilters(resetPagination = true) {
    const q = state.search.trim().toLowerCase();
    const terms = q ? q.split(/\s+/).filter(Boolean) : [];

    let list = ALL_HOBBIES.filter((h) => {
      if (!matchesPersonalFilter(h)) return false;
      if (state.tier && h.tier !== state.tier) return false;
      if (state.category && h.category !== state.category) return false;
      if (state.setting && h.setting !== state.setting) return false;
      if (state.cost && h.cost !== state.cost) return false;
      if (state.videoOnly && !h.commonsVideo) return false;

      if (terms.length > 0) {
        const hay = [
          h.name,
          h.category,
          h.tier,
          h.parent || "",
          h.whatIsIt,
          h.origin,
          h.wherePopular,
          h.starterTip,
          (h.tags || []).join(" "),
        ]
          .join(" ")
          .toLowerCase();
        for (const t of terms) {
          if (!hay.includes(t)) return false;
        }
      }
      return true;
    });

    if (state.sort === "az") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (state.sort === "za") {
      list.sort((a, b) => b.name.localeCompare(a.name));
    } else if (state.sort === "myrank") {
      list.sort(
        (a, b) =>
          (RANK_SORT_ORDER[getStatus(a.id)] ?? 5) - (RANK_SORT_ORDER[getStatus(b.id)] ?? 5) ||
          a.name.localeCompare(b.name)
      );
    } else if (state.sort === "video") {
      list.sort((a, b) => Number(Boolean(b.commonsVideo)) - Number(Boolean(a.commonsVideo)) || a.name.localeCompare(b.name));
    } else if (state.sort === "cost") {
      list.sort((a, b) => (COST_ORDER[a.cost] ?? 9) - (COST_ORDER[b.cost] ?? 9) || a.name.localeCompare(b.name));
    } else {
      list.sort(
        (a, b) =>
          (TIER_ORDER[a.tier] ?? 9) - (TIER_ORDER[b.tier] ?? 9) ||
          a.category.localeCompare(b.category) ||
          a.name.localeCompare(b.name)
      );
    }

    state.filtered = list;
    if (resetPagination) {
      state.gridLimit = PAGE_SIZE_GRID;
      state.tableLimit = PAGE_SIZE_TABLE;
    }

    syncFilterUI();
    renderCurrentView();
  }

  function syncFilterUI() {
    els.tierFilter.value = state.tier;
    els.categoryFilter.value = state.category;
    els.settingFilter.value = state.setting;
    els.costFilter.value = state.cost;
    els.personalFilter.value = state.personal;
    els.sortFilter.value = state.sort;
    els.videoOnlyToggle.checked = state.videoOnly;
    els.clearSearchBtn.classList.toggle("hidden", !state.search);

    els.tierCards.forEach((card) => {
      card.classList.toggle("active", card.dataset.tier === state.tier);
    });

    const hasActive = Boolean(
      state.search ||
        state.tier ||
        state.category ||
        state.setting ||
        state.cost ||
        state.videoOnly ||
        state.personal !== "active"
    );
    els.resetFiltersBtn.classList.toggle("hidden", !hasActive);

    const n = state.filtered.length;
    const total = ALL_HOBBIES.length;
    const { archived } = countPersonalStats();
    const archNote = state.personal === "active" && archived > 0 ? ` (${archived} archived hidden)` : "";
    els.resultsCount.innerHTML =
      n === total
        ? `Showing all <strong>${total.toLocaleString()}</strong> cataloged hobbies`
        : `Showing <strong>${n.toLocaleString()}</strong> of ${total.toLocaleString()} hobbies${archNote}`;

    const personalLabels = {
      unrated: "Unrated Only",
      rated: "All Ranked",
      S: "🔥 S-Tier: Must Try",
      A: "⭐ A-Tier: Really Want To",
      B: "💡 B-Tier: Maybe Someday",
      C: "👀 C-Tier: Mild Curiosity",
      done: "✅ Already Tried",
      archived: "🗄️ Archived Only",
      all: "Including Archived",
    };

    const pills = [];
    if (state.personal !== "active") {
      pills.push({ label: personalLabels[state.personal] || state.personal, clear: () => (state.personal = "active") });
    }
    if (state.tier) pills.push({ label: state.tier, clear: () => (state.tier = "") });
    if (state.category) pills.push({ label: state.category, clear: () => (state.category = "") });
    if (state.setting) pills.push({ label: `Setting: ${state.setting}`, clear: () => (state.setting = "") });
    if (state.cost) pills.push({ label: `Cost: ${state.cost}`, clear: () => (state.cost = "") });
    if (state.videoOnly) pills.push({ label: "Has Embedded Video", clear: () => (state.videoOnly = false) });
    if (state.search) {
      pills.push({
        label: `“${state.search}”`,
        clear: () => {
          state.search = "";
          els.searchInput.value = "";
        },
      });
    }

    els.activeFilterPills.innerHTML = "";
    pills.forEach((p) => {
      const span = document.createElement("span");
      span.className = "filter-pill";
      span.innerHTML = `${escHtml(p.label)} <button aria-label="Remove filter">✕</button>`;
      span.querySelector("button").addEventListener("click", () => {
        p.clear();
        applyFilters();
      });
      els.activeFilterPills.appendChild(span);
    });
  }

  function renderCurrentView() {
    // Tier List view always displays (even if current search filters are empty)
    const isTierList = state.view === "tierlist";
    const isEmpty = !isTierList && state.filtered.length === 0;

    els.emptyState.classList.toggle("hidden", !isEmpty);
    els.gridView.classList.toggle("hidden", isEmpty || state.view !== "grid");
    els.tierListView.classList.toggle("hidden", !isTierList);
    els.treeView.classList.toggle("hidden", isEmpty || state.view !== "tree");
    els.tableView.classList.toggle("hidden", isEmpty || state.view !== "table");
    els.insightsView.classList.toggle("hidden", isEmpty || state.view !== "insights");

    if (isTierList) {
      renderTierListBoard();
      return;
    }
    if (isEmpty) return;

    if (state.view === "grid") renderGrid();
    else if (state.view === "tree") renderTree();
    else if (state.view === "table") renderTable();
    else if (state.view === "insights") renderInsights();
  }

  function buildMediaMarkup(h) {
    const vis = catVisual(h.category);
    if (h.photo) {
      return `<img src="${escHtml(h.photo)}" alt="${escHtml(h.name)}" loading="lazy" decoding="async" onerror="this.outerHTML='<div class=\\'card-media-fallback\\' style=\\'background:${vis.grad}\\'><span>${vis.icon}</span>${escHtml(h.name)}</div>'" />`;
    }
    return `<div class="card-media-fallback" style="background:${vis.grad}"><span>${vis.icon}</span>${escHtml(h.name)}</div>`;
  }

  function renderGrid() {
    const slice = state.filtered.slice(0, state.gridLimit);
    const html = slice
      .map((h) => {
        const st = getStatus(h.id);
        const isArch = st === "archived";
        const vis = catVisual(h.category);
        return `
        <article class="hobby-card" data-id="${escHtml(h.id)}">
          <div class="card-media">
            ${buildMediaMarkup(h)}
            <div class="card-media-overlay">
              <div class="card-media-badges">
                <span class="tier-badge ${tierBadgeClass(h.tier)}">${tierShortLabel(h.tier)}</span>
                ${h.commonsVideo ? `<span class="video-pill">▶ Video</span>` : ""}
                ${statusPillMarkup(st)}
              </div>
              <button
                class="archive-icon-btn ${isArch ? "is-archived" : ""}"
                data-triage="${escHtml(h.id)}"
                data-status="archived"
                title="${isArch ? "Restore from Archive" : "Archive (Not interested)"}"
                aria-label="${isArch ? "Restore" : "Archive"} ${escHtml(h.name)}"
              >${isArch ? "↺" : "🗄️"}</button>
            </div>
          </div>
          <div class="card-body">
            <div class="card-cat">${vis.icon} ${escHtml(h.category)}</div>
            <h3 class="card-title">${escHtml(h.name)}</h3>
            <p class="card-desc">${escHtml(h.whatIsIt)}</p>
            <div class="card-facts">
              <div class="card-fact-line" title="${escHtml(h.origin)}"><strong>Origin:</strong> ${escHtml(h.origin)}</div>
              <div class="card-fact-line" title="${escHtml(h.wherePopular)}"><strong>Popular:</strong> ${escHtml(h.wherePopular)}</div>
            </div>
            <div class="card-meta-row">
              <span class="mini-tag">${escHtml(h.setting)}</span>
              <span class="mini-tag">${escHtml(h.cost)} Cost</span>
              ${h.children && h.children.length ? `<span class="mini-tag">${h.children.length} sub-hobbies</span>` : ""}
            </div>
            <div class="card-triage" aria-label="Rate interest">
              <span class="triage-label">Try:</span>
              <button class="triage-btn ${st === "S" ? "active-S" : ""}" data-triage="${escHtml(h.id)}" data-status="S" title="S-Tier: Must Try">S</button>
              <button class="triage-btn ${st === "A" ? "active-A" : ""}" data-triage="${escHtml(h.id)}" data-status="A" title="A-Tier: Really Want To">A</button>
              <button class="triage-btn ${st === "B" ? "active-B" : ""}" data-triage="${escHtml(h.id)}" data-status="B" title="B-Tier: Maybe Someday">B</button>
              <button class="triage-btn ${st === "C" ? "active-C" : ""}" data-triage="${escHtml(h.id)}" data-status="C" title="C-Tier: Mild Curiosity">C</button>
              <button class="triage-btn ${st === "done" ? "active-done" : ""}" data-triage="${escHtml(h.id)}" data-status="done" title="Already Tried">✓</button>
              <button class="triage-btn triage-archive ${isArch ? "active-archived" : ""}" data-triage="${escHtml(h.id)}" data-status="archived" title="${isArch ? "Restore from Archive" : "Archive (Not interested)"}">${isArch ? "↺" : "✕"}</button>
            </div>
          </div>
        </article>`;
      })
      .join("");

    els.hobbyGrid.innerHTML = html;

    const remaining = state.filtered.length - slice.length;
    els.loadMoreWrap.classList.toggle("hidden", remaining <= 0);
    if (remaining > 0) {
      els.loadMoreBtn.textContent = `Load ${Math.min(PAGE_SIZE_GRID, remaining)} More Hobbies`;
      els.loadMoreHint.textContent = `Showing ${slice.length} of ${state.filtered.length} matching hobbies`;
    }
  }

  function renderTierMiniCard(h, currentStatus) {
    const opts = [
      { v: "S", t: "🔥 S · Must Try" },
      { v: "A", t: "⭐ A · Want To" },
      { v: "B", t: "💡 B · Maybe" },
      { v: "C", t: "👀 C · Curious" },
      { v: "done", t: "✅ Tried" },
      { v: "archived", t: "🗄️ Archive" },
      { v: "", t: "↺ Unrate" },
    ]
      .map((o) => `<option value="${o.v}" ${o.v === currentStatus ? "selected" : ""}>${o.t}</option>`)
      .join("");

    return `
      <div class="tier-mini-card" draggable="true" data-drag-id="${escHtml(h.id)}">
        ${h.photo ? `<img class="tier-mini-thumb" src="${escHtml(h.photo)}" alt="${escHtml(h.name)}" loading="lazy" data-open-id="${escHtml(h.id)}" />` : ""}
        <div class="tier-mini-body">
          <div class="tier-mini-title" data-open-id="${escHtml(h.id)}">${escHtml(h.name)}</div>
          <div class="tier-mini-actions">
            <select class="tier-mini-select" data-move-id="${escHtml(h.id)}" aria-label="Change tier for ${escHtml(h.name)}">${opts}</select>
            <button class="tier-mini-remove" data-unrate-id="${escHtml(h.id)}" title="${currentStatus === "archived" ? "Restore to active list" : "Remove from tier"}">${currentStatus === "archived" ? "↺" : "✕"}</button>
          </div>
        </div>
      </div>`;
  }

  function renderTierListBoard() {
    const q = state.search.trim().toLowerCase();
    const { rated, archived, byRank } = countPersonalStats();
    const reviewed = rated + archived;

    els.tierListSummary.innerHTML =
      reviewed === 0
        ? `You haven't rated or archived any hobbies yet. Click <strong>S / A / B / C / ✓</strong> or <strong>🗄️ Archive</strong> on any card in the Gallery to build your personal tier list!`
        : `Reviewed <strong>${reviewed.toLocaleString()}</strong> of ${ALL_HOBBIES.length.toLocaleString()} hobbies · <strong>${byRank.S}</strong> Must Try · <strong>${byRank.A}</strong> Want To · <strong>${byRank.B}</strong> Maybe · <strong>${byRank.C}</strong> Curious · <strong>${byRank.done}</strong> Tried · <strong>${archived}</strong> Archived. Drag cards between tiers to reorganize.`;

    const matchesSearch = (h) => !q || `${h.name} ${h.category} ${h.origin} ${(h.tags || []).join(" ")}`.toLowerCase().includes(q);

    els.tierBoard.innerHTML = RANK_DEFS.map((r) => {
      const items = ALL_HOBBIES.filter((h) => getStatus(h.id) === r.key && matchesSearch(h)).sort((a, b) =>
        a.name.localeCompare(b.name)
      );
      return `
        <div class="tier-row tier-row-${r.key}" data-drop-tier="${r.key}">
          <div class="tier-row-label">
            <span class="tier-letter">${r.letter}</span>
            <span class="tier-name">${r.label}</span>
            <span class="tier-qty">${items.length}</span>
          </div>
          <div class="tier-row-items">
            ${
              items.length
                ? items.map((h) => renderTierMiniCard(h, r.key)).join("")
                : `<div class="tier-empty-drop">Drop hobbies here or click <strong>&nbsp;${r.letter}&nbsp;</strong> on any card in the Gallery</div>`
            }
          </div>
        </div>`;
    }).join("");

    // Archived drawer
    const archItems = ALL_HOBBIES.filter((h) => getStatus(h.id) === "archived" && matchesSearch(h)).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
    els.drawerArchivedCount.textContent = String(archived);
    els.archivedGrid.innerHTML = archItems.length
      ? archItems.map((h) => renderTierMiniCard(h, "archived")).join("")
      : `<div class="tier-empty-drop">No archived hobbies yet. Click <strong>🗄️</strong> on any hobby you're not interested in to hide it here.</div>`;
  }

  function renderTree() {
    const byCat = new Map();
    state.filtered.forEach((h) => {
      if (!byCat.has(h.category)) byCat.set(h.category, []);
      byCat.get(h.category).push(h);
    });

    const cats = [...byCat.keys()].sort();
    els.taxonomyTree.innerHTML = cats
      .map((cat, idx) => {
        const items = byCat.get(cat);
        const vis = catVisual(cat);
        const core = items.filter((i) => i.tier === "Core Everyday Hobby");
        const sub = items.filter((i) => i.tier === "Distinct Sub-Discipline");
        const niche = items.filter((i) => i.tier === "Micro-Niche & Fandom");

        const renderChips = (arr) =>
          arr.length
            ? arr
                .map((h) => {
                  const st = getStatus(h.id);
                  const badge = st && RANK_BY_KEY[st] ? ` ${RANK_BY_KEY[st].short}` : st === "archived" ? " 🗄️" : "";
                  return `<button class="tree-chip" data-id="${escHtml(h.id)}">${escHtml(h.name)}${badge}${h.commonsVideo ? " 🎬" : ""}</button>`;
                })
                .join("")
            : `<span class="mini-tag">None in current filter</span>`;

        return `
        <details class="tree-domain" ${idx < 3 || cats.length <= 4 ? "open" : ""}>
          <summary>
            <span>${vis.icon} ${escHtml(cat)}</span>
            <span class="tree-domain-counts">
              <span class="tier-badge badge-core">${core.length} Core</span>
              <span class="tier-badge badge-sub">${sub.length} Sub</span>
              <span class="tier-badge badge-niche">${niche.length} Niche</span>
            </span>
          </summary>
          <div class="tree-tiers-cols">
            <div class="tree-col">
              <h4><span class="tier-badge badge-core">Level 1</span> Core Everyday (${core.length})</h4>
              <div class="tree-chip-list">${renderChips(core)}</div>
            </div>
            <div class="tree-col">
              <h4><span class="tier-badge badge-sub">Level 2</span> Sub-Disciplines (${sub.length})</h4>
              <div class="tree-chip-list">${renderChips(sub)}</div>
            </div>
            <div class="tree-col">
              <h4><span class="tier-badge badge-niche">Level 3</span> Micro-Niches (${niche.length})</h4>
              <div class="tree-chip-list">${renderChips(niche)}</div>
            </div>
          </div>
        </details>`;
      })
      .join("");
  }

  function renderTable() {
    const slice = state.filtered.slice(0, state.tableLimit);
    els.tableBody.innerHTML = slice
      .map((h) => {
        const st = getStatus(h.id);
        return `
      <tr data-id="${escHtml(h.id)}">
        <td>
          <div class="table-hobby-cell">
            ${h.photo ? `<img class="table-thumb" src="${escHtml(h.photo)}" alt="" loading="lazy" />` : `<div class="table-thumb"></div>`}
            <span class="table-name">${escHtml(h.name)} ${statusPillMarkup(st)}</span>
          </div>
        </td>
        <td><span class="tier-badge ${tierBadgeClass(h.tier)}">${tierShortLabel(h.tier)}</span></td>
        <td>${escHtml(h.category)}</td>
        <td>${escHtml(h.origin)}</td>
        <td>${escHtml(h.wherePopular)}</td>
        <td>${escHtml(h.setting)}</td>
        <td>${escHtml(h.cost)}</td>
        <td>${h.photo ? "📷" : ""} ${h.commonsVideo ? "🎬" : ""} 📺</td>
      </tr>`;
      })
      .join("");

    const remaining = state.filtered.length - slice.length;
    els.tableLoadMoreWrap.classList.toggle("hidden", remaining <= 0);
    if (remaining > 0) {
      els.tableLoadMoreBtn.textContent = `Show ${Math.min(PAGE_SIZE_TABLE, remaining)} More Rows (${remaining} left)`;
    }
  }

  function renderInsights() {
    const list = state.filtered;
    const countBy = (fn) => {
      const m = {};
      list.forEach((h) => {
        const k = fn(h);
        m[k] = (m[k] || 0) + 1;
      });
      return Object.entries(m).sort((a, b) => b[1] - a[1]);
    };

    const cats = countBy((h) => h.category);
    const maxCat = cats[0]?.[1] || 1;
    const settings = countBy((h) => h.setting);
    const maxSet = settings[0]?.[1] || 1;
    const costs = countBy((h) => h.cost);
    const maxCost = costs[0]?.[1] || 1;

    const regionKeywords = [
      "Japan", "United States", "United Kingdom", "Germany", "France", "China",
      "Italy", "Netherlands", "Canada", "Australia", "South Korea", "India",
      "Scandinavia", "Spain", "Brazil", "Russia", "Middle East", "Southeast Asia",
      "Europe", "Worldwide",
    ];
    const regionCounts = regionKeywords
      .map((reg) => ({
        name: reg,
        count: list.filter((h) => (h.wherePopular + " " + h.origin).toLowerCase().includes(reg.toLowerCase())).length,
      }))
      .filter((r) => r.count > 0)
      .sort((a, b) => b.count - a.count);

    els.insightsContent.innerHTML = `
      <div class="insight-panel span-2">
        <h3>Explore by Cultural &amp; Geographic Hotspot</h3>
        <p class="insight-sub">Click any region to filter hobbies originated in or famously popular across that part of the world.</p>
        <div class="region-chips">
          ${regionCounts
            .map(
              (r) =>
                `<button class="region-btn" data-region="${escHtml(r.name)}">🌍 ${escHtml(r.name)} <span>(${r.count})</span></button>`
            )
            .join("")}
        </div>
      </div>

      <div class="insight-panel span-2">
        <h3>Hobbies by Domain (${cats.length} Domains)</h3>
        <p class="insight-sub">Click any domain bar to filter the gallery.</p>
        ${cats
          .map(
            ([cat, n]) => `
          <div class="bar-row" data-cat-jump="${escHtml(cat)}">
            <div class="bar-label">${catVisual(cat).icon} ${escHtml(cat)}</div>
            <div class="bar-track"><div class="bar-fill" style="width:${(100 * n) / maxCat}%"></div></div>
            <div class="bar-count">${n}</div>
          </div>`
          )
          .join("")}
      </div>

      <div class="insight-panel">
        <h3>By Setting</h3>
        <p class="insight-sub">Where these pastimes take place.</p>
        ${settings
          .map(
            ([k, n]) => `
          <div class="bar-row" data-set-jump="${escHtml(k)}">
            <div class="bar-label">${escHtml(k)}</div>
            <div class="bar-track"><div class="bar-fill" style="width:${(100 * n) / maxSet}%"></div></div>
            <div class="bar-count">${n}</div>
          </div>`
          )
          .join("")}
      </div>

      <div class="insight-panel">
        <h3>By Entry Cost</h3>
        <p class="insight-sub">Typical barrier to get started.</p>
        ${costs
          .map(
            ([k, n]) => `
          <div class="bar-row" data-cost-jump="${escHtml(k)}">
            <div class="bar-label">${escHtml(k)}</div>
            <div class="bar-track"><div class="bar-fill" style="width:${(100 * n) / maxCost}%"></div></div>
            <div class="bar-count">${n}</div>
          </div>`
          )
          .join("")}
      </div>
    `;
  }

  function updateModalTriageUI(id) {
    const st = getStatus(id);
    const isArch = st === "archived";
    els.modalArchiveBtn.textContent = isArch ? "↺ Restore" : "🗄️ Archive";
    els.modalBody.querySelectorAll("[data-modal-rank]").forEach((btn) => {
      const k = btn.dataset.modalRank;
      btn.className = `modal-rank-btn ${st === k ? `active-${k}` : ""}`;
    });
  }

  function openModal(id) {
    const h = BY_ID.get(id);
    if (!h) return;
    state.activeModalId = id;

    const vis = catVisual(h.category);
    const st = getStatus(h.id);
    const parentObj = h.parentId ? BY_ID.get(h.parentId) : null;
    const childObjs = (h.children || []).map((cid) => BY_ID.get(cid)).filter(Boolean);
    const relatedSameCat = ALL_HOBBIES.filter((x) => x.category === h.category && x.id !== h.id && getStatus(x.id) !== "archived").slice(0, 8);

    els.modalArchiveBtn.textContent = st === "archived" ? "↺ Restore" : "🗄️ Archive";

    const heroMedia = h.photo
      ? `<div class="modal-hero-img-wrap"><img src="${escHtml(h.photo)}" alt="${escHtml(h.name)}" /></div>`
      : `<div class="modal-hero-img-wrap" style="background:${vis.grad}; height:210px;"><div class="card-media-fallback"><span>${vis.icon}</span>${escHtml(h.name)}</div></div>`;

    const commonsVideoHtml = h.commonsVideo
      ? `
        <div class="commons-video-box">
          <video controls preload="metadata" ${h.commonsVideo.poster ? `poster="${escHtml(h.commonsVideo.poster)}"` : ""}>
            <source src="${escHtml(h.commonsVideo.url)}" type="${escHtml(h.commonsVideo.mime || "video/webm")}" />
            Your browser does not support embedded WebM playback.
          </video>
          <p class="commons-video-caption">
            Open-licensed video from Wikimedia Commons: <strong>${escHtml(h.commonsVideo.title)}</strong>
            ${h.commonsVideo.duration ? ` (${h.commonsVideo.duration}s)` : ""}
            ${h.commonsVideo.commonsPage ? ` · <a href="${escHtml(h.commonsVideo.commonsPage)}" target="_blank" rel="noopener">Source &amp; License ↗</a>` : ""}
          </p>
        </div>`
      : "";

    const yt = h.videoLinks || {};

    els.modalBody.innerHTML = `
      ${heroMedia}
      <div class="modal-content">
        <div class="modal-badges">
          <span class="tier-badge ${tierBadgeClass(h.tier)}">${escHtml(h.tier)}</span>
          <span class="mini-tag">${vis.icon} ${escHtml(h.category)}</span>
          <span class="mini-tag">${escHtml(h.setting)}</span>
          <span class="mini-tag">${escHtml(h.cost)} Cost</span>
          ${parentObj ? `<button class="tree-chip" data-modal-jump="${escHtml(parentObj.id)}">↑ Parent: ${escHtml(parentObj.name)}</button>` : h.parent ? `<span class="mini-tag">Parent: ${escHtml(h.parent)}</span>` : ""}
        </div>

        <h2 class="modal-title" id="modalTitle">${escHtml(h.name)}</h2>
        <p class="modal-lead">${escHtml(h.whatIsIt)}</p>

        <div class="modal-triage-box">
          <div class="modal-triage-head">
            <h4>🏆 How much do you want to try this?</h4>
            <span class="modal-triage-hint">Shortcuts: 1–5 rank · A archive · ←/→ browse</span>
          </div>
          <div class="modal-triage-row">
            <button class="modal-rank-btn ${st === "S" ? "active-S" : ""}" data-modal-rank="S">🔥 S · Must Try</button>
            <button class="modal-rank-btn ${st === "A" ? "active-A" : ""}" data-modal-rank="A">⭐ A · Really Want To</button>
            <button class="modal-rank-btn ${st === "B" ? "active-B" : ""}" data-modal-rank="B">💡 B · Maybe Someday</button>
            <button class="modal-rank-btn ${st === "C" ? "active-C" : ""}" data-modal-rank="C">👀 C · Mild Curiosity</button>
            <button class="modal-rank-btn ${st === "done" ? "active-done" : ""}" data-modal-rank="done">✅ Already Tried</button>
            <button class="modal-rank-btn ${st === "archived" ? "active-archived" : ""}" data-modal-rank="archived">🗄️ Not Interested (Archive)</button>
          </div>
        </div>

        <div class="detail-grid">
          <div class="detail-box">
            <h4>🏛 Origin &amp; History</h4>
            <p>${escHtml(h.origin)}</p>
          </div>
          <div class="detail-box">
            <h4>🌍 Where It's Popular</h4>
            <p>${escHtml(h.wherePopular)}</p>
          </div>
          ${
            h.starterTip
              ? `<div class="detail-box full">
                  <h4>🚀 How to Get Started</h4>
                  <p>${escHtml(h.starterTip)}</p>
                </div>`
              : ""
          }
        </div>

        <div class="video-section">
          <h4>🎬 Watch &amp; Learn — Videos</h4>
          ${commonsVideoHtml}
          <div class="yt-links-grid">
            <a class="yt-card" href="${escHtml(yt.tutorial || "#")}" target="_blank" rel="noopener">
              <span class="yt-card-top">▶ YouTube</span>
              <span class="yt-card-title">Beginner Guide &amp; Tutorial</span>
              <span class="yt-card-sub">Learn the basics of ${escHtml(h.name)}</span>
            </a>
            <a class="yt-card" href="${escHtml(yt.showcase || "#")}" target="_blank" rel="noopener">
              <span class="yt-card-top">▶ YouTube</span>
              <span class="yt-card-title">Documentary &amp; Showcase</span>
              <span class="yt-card-sub">See masters &amp; competitions in action</span>
            </a>
            <a class="yt-card" href="${escHtml(yt.history || "#")}" target="_blank" rel="noopener">
              <span class="yt-card-top">▶ YouTube</span>
              <span class="yt-card-title">Origin &amp; Deep Dive</span>
              <span class="yt-card-sub">History and culture behind it</span>
            </a>
          </div>
        </div>

        ${
          childObjs.length
            ? `<div class="related-section">
                <h4>🌿 Sub-Disciplines &amp; Niches Under ${escHtml(h.name)}</h4>
                <div class="related-chips">
                  ${childObjs
                    .map(
                      (c) =>
                        `<button class="tree-chip" data-modal-jump="${escHtml(c.id)}">${escHtml(c.name)} <span class="mini-tag">${tierShortLabel(c.tier)}</span></button>`
                    )
                    .join("")}
                </div>
              </div>`
            : ""
        }

        ${
          relatedSameCat.length
            ? `<div class="related-section">
                <h4>More in ${escHtml(h.category)}</h4>
                <div class="related-chips">
                  ${relatedSameCat
                    .map((r) => `<button class="tree-chip" data-modal-jump="${escHtml(r.id)}">${escHtml(r.name)}</button>`)
                    .join("")}
                </div>
              </div>`
            : ""
        }

        <div class="modal-footer-links">
          ${
            h.wikiUrl
              ? `<a class="btn btn-accent" href="${escHtml(h.wikiUrl)}" target="_blank" rel="noopener">📖 Read Full Wikipedia Article ↗</a>`
              : ""
          }
          ${
            h.photo
              ? `<a class="btn btn-ghost" href="${escHtml(h.photo)}" target="_blank" rel="noopener">🖼 Open High-Res Photo ↗</a>`
              : ""
          }
          ${(h.tags || [])
            .map((t) => `<button class="mini-tag" style="border:none;cursor:pointer" data-tag-jump="${escHtml(t)}">#${escHtml(t)}</button>`)
            .join("")}
        </div>
      </div>
    `;

    els.detailModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    els.modalBody.scrollTop = 0;
  }

  function closeModal() {
    const vid = els.modalBody.querySelector("video");
    if (vid) vid.pause();
    els.detailModal.classList.add("hidden");
    document.body.style.overflow = "";
    state.activeModalId = null;
  }

  function stepModal(delta) {
    if (!state.activeModalId || state.filtered.length === 0) return;
    const idx = state.filtered.findIndex((h) => h.id === state.activeModalId);
    const nextIdx = idx === -1 ? 0 : (idx + delta + state.filtered.length) % state.filtered.length;
    openModal(state.filtered[nextIdx].id);
  }

  function exportFilteredCsv() {
    const cols = [
      "Name",
      "My Interest Tier",
      "Granularity Tier",
      "Domain",
      "Parent",
      "What Is It",
      "Origin",
      "Where Popular",
      "Getting Started",
      "Setting",
      "Cost",
      "Photo URL",
      "Wikipedia URL",
      "YouTube Tutorial URL",
    ];
    const csvEsc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [cols.join(",")];
    state.filtered.forEach((h) => {
      const st = getStatus(h.id);
      const myTier = st === "archived" ? "Archived" : st ? RANK_BY_KEY[st]?.label || st : "";
      rows.push(
        [
          h.name,
          myTier,
          h.tier,
          h.category,
          h.parent || "",
          h.whatIsIt,
          h.origin,
          h.wherePopular,
          h.starterTip,
          h.setting,
          h.cost,
          h.photo || "",
          h.wikiUrl || "",
          h.videoLinks?.tutorial || "",
        ]
          .map(csvEsc)
          .join(",")
      );
    });
    const blob = new Blob(["\uFEFF" + rows.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    downloadBlob(blob, `world-atlas-of-hobbies-${state.filtered.length}.csv`);
  }

  function exportMyListJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: 1,
      personalMap: state.personalMap,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    downloadBlob(blob, "my-hobby-tier-list-backup.json");
  }

  // ---------- Transfer link: encode the personal list into the URL hash ----------
  const LINK_PREFIX = "#list=";
  const VALID_STATUSES = new Set(["S", "A", "B", "C", "done", "archived"]);

  function bytesToB64url(bytes) {
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function b64urlToBytes(str) {
    const b64 = str.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "===".slice((b64.length + 3) % 4));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  }

  async function pipeBytes(bytes, stream) {
    const out = new Response(new Blob([bytes]).stream().pipeThrough(stream));
    return new Uint8Array(await out.arrayBuffer());
  }

  async function encodeListCode(map) {
    const bytes = new TextEncoder().encode(JSON.stringify(map));
    if (typeof CompressionStream === "function") {
      try {
        return "1." + bytesToB64url(await pipeBytes(bytes, new CompressionStream("deflate-raw")));
      } catch {
        // Fall through to uncompressed
      }
    }
    return "0." + bytesToB64url(bytes);
  }

  async function decodeListCode(code) {
    const dot = code.indexOf(".");
    const ver = code.slice(0, dot);
    let bytes = b64urlToBytes(code.slice(dot + 1));
    if (ver === "1") bytes = await pipeBytes(bytes, new DecompressionStream("deflate-raw"));
    else if (ver !== "0") throw new Error("Unknown link version");
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    const map = {};
    Object.entries(parsed || {}).forEach(([k, v]) => {
      if (BY_ID.has(k) && VALID_STATUSES.has(v)) map[k] = v;
    });
    return map;
  }

  const plural = (n) => `${n} ${n === 1 ? "hobby" : "hobbies"}`;

  async function shareMyListLink() {
    const entries = Object.keys(state.personalMap).filter((id) => BY_ID.has(id));
    if (!entries.length) {
      showToast("Your list is empty — rate or archive some hobbies first.");
      return;
    }
    const url = location.origin + location.pathname + LINK_PREFIX + (await encodeListCode(state.personalMap));
    const isTouch = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    if (isTouch && navigator.share) {
      try {
        await navigator.share({ title: "My hobby tier list", url });
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Transfer link copied (${plural(entries.length)}). Open it on your other device.`);
    } catch {
      window.prompt("Copy this link and open it on your other device:", url);
    }
  }

  async function importFromLinkHash() {
    if (!location.hash.startsWith(LINK_PREFIX)) return;
    const code = location.hash.slice(LINK_PREFIX.length);
    history.replaceState(null, "", location.pathname + location.search);
    let incoming;
    try {
      incoming = await decodeListCode(code);
    } catch {
      showToast("That transfer link is broken or incomplete.");
      return;
    }
    const n = Object.keys(incoming).length;
    if (!n) {
      showToast("That transfer link has no hobbies in it.");
      return;
    }
    const current = Object.keys(state.personalMap).length;
    const ok = window.confirm(
      `Load a tier list with ${plural(n)} from this link?\n\n` +
        (current ? `This replaces the ${plural(current)} currently saved on this device.` : "Nothing is saved on this device yet.")
    );
    if (!ok) return;
    const snapshot = { ...state.personalMap };
    state.personalMap = incoming;
    savePersonalMap();
    switchToView("tierlist");
    applyFilters(false);
    showToast(`Loaded ${plural(n)} from transfer link`, () => {
      state.personalMap = snapshot;
      savePersonalMap();
      applyFilters(false);
    });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function resetAllFilters() {
    state.search = "";
    state.tier = "";
    state.category = "";
    state.setting = "";
    state.cost = "";
    state.personal = "active";
    state.videoOnly = false;
    els.searchInput.value = "";
    applyFilters();
  }

  function switchToView(viewName) {
    state.view = viewName;
    els.viewBtns.forEach((b) => {
      const match = b.dataset.view === viewName;
      b.classList.toggle("active", match);
      b.setAttribute("aria-selected", String(match));
    });
    renderCurrentView();
  }

  function bindEvents() {
    let searchTimer = null;
    els.searchInput.addEventListener("input", () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        state.search = els.searchInput.value;
        applyFilters();
      }, 140);
    });

    els.clearSearchBtn.addEventListener("click", () => {
      els.searchInput.value = "";
      state.search = "";
      applyFilters();
      els.searchInput.focus();
    });

    els.tierCards.forEach((card) => {
      card.addEventListener("click", () => {
        const t = card.dataset.tier;
        state.tier = state.tier === t ? "" : t;
        if (state.view === "tierlist") switchToView("grid");
        applyFilters();
        document.getElementById("controlsBar").scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    els.tierFilter.addEventListener("change", () => { state.tier = els.tierFilter.value; applyFilters(); });
    els.categoryFilter.addEventListener("change", () => { state.category = els.categoryFilter.value; applyFilters(); });
    els.settingFilter.addEventListener("change", () => { state.setting = els.settingFilter.value; applyFilters(); });
    els.costFilter.addEventListener("change", () => { state.cost = els.costFilter.value; applyFilters(); });
    els.personalFilter.addEventListener("change", () => { state.personal = els.personalFilter.value; applyFilters(); });
    els.sortFilter.addEventListener("change", () => { state.sort = els.sortFilter.value; applyFilters(); });
    els.videoOnlyToggle.addEventListener("change", () => { state.videoOnly = els.videoOnlyToggle.checked; applyFilters(); });

    els.archivedQuickBtn.addEventListener("click", () => {
      if (state.view === "tierlist") {
        els.archivedDrawer.open = true;
        els.archivedDrawer.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        state.personal = state.personal === "archived" ? "active" : "archived";
        applyFilters();
      }
    });

    els.resetFiltersBtn.addEventListener("click", resetAllFilters);
    els.emptyResetBtn.addEventListener("click", resetAllFilters);

    els.viewBtns.forEach((btn) => {
      btn.addEventListener("click", () => switchToView(btn.dataset.view));
    });

    els.loadMoreBtn.addEventListener("click", () => {
      state.gridLimit += PAGE_SIZE_GRID;
      renderGrid();
    });

    els.tableLoadMoreBtn.addEventListener("click", () => {
      state.tableLimit += PAGE_SIZE_TABLE;
      renderTable();
    });

    els.expandAllTree.addEventListener("click", () => {
      els.taxonomyTree.querySelectorAll("details").forEach((d) => (d.open = true));
    });
    els.collapseAllTree.addEventListener("click", () => {
      els.taxonomyTree.querySelectorAll("details").forEach((d) => (d.open = false));
    });

    // Gallery Card clicks (triage buttons or open modal)
    els.hobbyGrid.addEventListener("click", (e) => {
      const triageBtn = e.target.closest("[data-triage]");
      if (triageBtn) {
        e.stopPropagation();
        setHobbyStatus(triageBtn.dataset.triage, triageBtn.dataset.status, { toggleIfSame: true, toast: true });
        return;
      }
      const card = e.target.closest(".hobby-card");
      if (card) openModal(card.dataset.id);
    });

    // My Tier List board clicks, selects, and drag-and-drop
    els.tierListView.addEventListener("click", (e) => {
      const openEl = e.target.closest("[data-open-id]");
      if (openEl) {
        openModal(openEl.dataset.openId);
        return;
      }
      const unrateBtn = e.target.closest("[data-unrate-id]");
      if (unrateBtn) {
        setHobbyStatus(unrateBtn.dataset.unrateId, null, { toggleIfSame: false, toast: true });
      }
    });

    els.tierListView.addEventListener("change", (e) => {
      const sel = e.target.closest("[data-move-id]");
      if (sel) {
        setHobbyStatus(sel.dataset.moveId, sel.value || null, { toggleIfSame: false, toast: true });
      }
    });

    let draggedId = null;
    els.tierListView.addEventListener("dragstart", (e) => {
      const card = e.target.closest("[data-drag-id]");
      if (!card) return;
      draggedId = card.dataset.dragId;
      card.classList.add("dragging");
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", draggedId);
    });

    els.tierListView.addEventListener("dragend", (e) => {
      const card = e.target.closest("[data-drag-id]");
      if (card) card.classList.remove("dragging");
      els.tierListView.querySelectorAll(".drag-over").forEach((el) => el.classList.remove("drag-over"));
      draggedId = null;
    });

    els.tierListView.addEventListener("dragover", (e) => {
      const zone = e.target.closest("[data-drop-tier], #archivedDrawer");
      if (!zone) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      zone.classList.add("drag-over");
    });

    els.tierListView.addEventListener("dragleave", (e) => {
      const zone = e.target.closest("[data-drop-tier], #archivedDrawer");
      if (zone && !zone.contains(e.relatedTarget)) {
        zone.classList.remove("drag-over");
      }
    });

    els.tierListView.addEventListener("drop", (e) => {
      const zone = e.target.closest("[data-drop-tier], #archivedDrawer");
      if (!zone) return;
      e.preventDefault();
      zone.classList.remove("drag-over");
      const id = draggedId || e.dataTransfer.getData("text/plain");
      if (!id) return;
      const targetTier = zone.id === "archivedDrawer" ? "archived" : zone.dataset.dropTier;
      setHobbyStatus(id, targetTier, { toggleIfSame: false, toast: true });
    });

    els.restoreAllArchivedBtn.addEventListener("click", () => {
      const archivedIds = Object.keys(state.personalMap).filter((id) => state.personalMap[id] === "archived");
      if (!archivedIds.length) return;
      const snapshot = { ...state.personalMap };
      archivedIds.forEach((id) => delete state.personalMap[id]);
      savePersonalMap();
      applyFilters(false);
      showToast(`Restored ${archivedIds.length} archived hobbies`, () => {
        state.personalMap = snapshot;
        savePersonalMap();
        applyFilters(false);
      });
    });

    els.exportMyListBtn.addEventListener("click", exportMyListJson);
    els.shareMyListBtn.addEventListener("click", shareMyListLink);

    els.importMyListInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const incoming = parsed.personalMap || parsed;
          const valid = new Set(["S", "A", "B", "C", "done", "archived"]);
          let count = 0;
          Object.entries(incoming).forEach(([k, v]) => {
            if (BY_ID.has(k) && valid.has(v)) {
              state.personalMap[k] = v;
              count++;
            }
          });
          savePersonalMap();
          applyFilters(false);
          showToast(`Imported ${count} rated/archived hobbies!`);
        } catch {
          showToast("Could not import JSON file — invalid format.");
        }
        e.target.value = "";
      };
      reader.readAsText(file);
    });

    els.clearMyListBtn.addEventListener("click", () => {
      if (Object.keys(state.personalMap).length === 0) return;
      const snapshot = { ...state.personalMap };
      state.personalMap = {};
      savePersonalMap();
      applyFilters(false);
      showToast("Cleared your personal tier list & archive", () => {
        state.personalMap = snapshot;
        savePersonalMap();
        applyFilters(false);
      });
    });

    // Tree, Table, Insights clicks
    els.taxonomyTree.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-id]");
      if (chip) openModal(chip.dataset.id);
    });

    els.tableBody.addEventListener("click", (e) => {
      const row = e.target.closest("tr[data-id]");
      if (row) openModal(row.dataset.id);
    });

    els.insightsContent.addEventListener("click", (e) => {
      const reg = e.target.closest("[data-region]");
      if (reg) {
        state.search = reg.dataset.region;
        els.searchInput.value = state.search;
        switchToView("grid");
        applyFilters();
        return;
      }
      const cat = e.target.closest("[data-cat-jump]");
      if (cat) {
        state.category = cat.dataset.catJump;
        switchToView("grid");
        applyFilters();
        return;
      }
      const set = e.target.closest("[data-set-jump]");
      if (set) {
        state.setting = set.dataset.setJump;
        switchToView("grid");
        applyFilters();
        return;
      }
      const cost = e.target.closest("[data-cost-jump]");
      if (cost) {
        state.cost = cost.dataset.costJump;
        switchToView("grid");
        applyFilters();
      }
    });

    // Modal controls
    els.modalClose.addEventListener("click", closeModal);
    els.modalPrev.addEventListener("click", () => stepModal(-1));
    els.modalNext.addEventListener("click", () => stepModal(1));
    els.modalArchiveBtn.addEventListener("click", () => {
      if (state.activeModalId) {
        setHobbyStatus(state.activeModalId, "archived", { toggleIfSame: true, toast: true });
      }
    });
    els.detailModal.addEventListener("click", (e) => {
      if (e.target === els.detailModal) closeModal();
    });
    els.modalBody.addEventListener("click", (e) => {
      const rankBtn = e.target.closest("[data-modal-rank]");
      if (rankBtn && state.activeModalId) {
        setHobbyStatus(state.activeModalId, rankBtn.dataset.modalRank, { toggleIfSame: true, toast: true });
        return;
      }
      const jump = e.target.closest("[data-modal-jump]");
      if (jump) {
        openModal(jump.dataset.modalJump);
        return;
      }
      const tagJump = e.target.closest("[data-tag-jump]");
      if (tagJump) {
        closeModal();
        state.search = tagJump.dataset.tagJump;
        els.searchInput.value = state.search;
        switchToView("grid");
        applyFilters();
      }
    });

    // Keyboard shortcuts inside modal
    document.addEventListener("keydown", (e) => {
      if (els.detailModal.classList.contains("hidden")) return;
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      if (e.key === "Escape") closeModal();
      else if (e.key === "ArrowLeft") stepModal(-1);
      else if (e.key === "ArrowRight") stepModal(1);
      else if (e.key === "1") setHobbyStatus(state.activeModalId, "S", { toggleIfSame: true, toast: true });
      else if (e.key === "2") setHobbyStatus(state.activeModalId, "A", { toggleIfSame: true, toast: true });
      else if (e.key === "3") setHobbyStatus(state.activeModalId, "B", { toggleIfSame: true, toast: true });
      else if (e.key === "4") setHobbyStatus(state.activeModalId, "C", { toggleIfSame: true, toast: true });
      else if (e.key === "5") setHobbyStatus(state.activeModalId, "done", { toggleIfSame: true, toast: true });
      else if (e.key.toLowerCase() === "a") setHobbyStatus(state.activeModalId, "archived", { toggleIfSame: true, toast: true });
    });

    // Undo Toast
    els.undoToastBtn.addEventListener("click", () => {
      if (state.lastUndo) {
        const fn = state.lastUndo;
        state.lastUndo = null;
        els.undoToast.classList.add("hidden");
        fn();
      }
    });
    els.undoToastClose.addEventListener("click", () => {
      els.undoToast.classList.add("hidden");
      state.lastUndo = null;
    });

    // Header actions
    els.randomBtn.addEventListener("click", () => {
      const pool = state.filtered.length
        ? state.filtered
        : ALL_HOBBIES.filter((h) => getStatus(h.id) !== "archived");
      if (!pool.length) return;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      openModal(pick.id);
    });

    els.exportCsvBtn.addEventListener("click", exportFilteredCsv);
    els.printBtn.addEventListener("click", () => window.print());

    els.themeToggle.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      applyTheme(cur === "dark" ? "light" : "dark");
    });
  }

  function init() {
    initTheme();
    populateStatsAndDropdowns();
    bindEvents();
    applyFilters();
    importFromLinkHash();
    window.addEventListener("hashchange", importFromLinkHash);
  }

  init();
})();
