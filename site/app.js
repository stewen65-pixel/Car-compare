(() => {
  "use strict";

  const REPO_OWNER = "stewen65-pixel";
  const REPO_NAME = "Car-compare";
  const ISSUE_LABEL = "car-request";
  const STORAGE_COMPARE = "car_compare_selected_v1";
  const STORAGE_USER_NOTES = "car_user_notes_v1";
  const STORAGE_NOTE_TOKENS = "car_user_note_tokens_v1";
  const STORAGE_NICKNAME = "car_user_nickname_v1";
  const NOTES_API_BASE = "https://car-compare-api.stewen65.workers.dev";

  const state = {
    meta: {},
    cars: [],
    activeView: "catalog",
    search: "",
    category: "全部",
    filters: {
      adaptiveSusp: false,
      awd: false,
      hp280: false,
      cam360: false,
      activeOnly: false,
      globalDim: false,
    },
    sortBy: "order",
    cardMediaMode: {}, // id -> 'photo' | 'interior' | 'dim'
    openNotesCards: {},
    noteDraftType: {},
    userNotes: {},
    noteTokens: {},
    notesCloudStatus: "loading", // 'loading' | 'online' | 'offline'
    nickname: "",
    compareIds: [],
    compareMediaMode: {}, // id -> 'dim' | 'interior'
    diffOnly: false,
    matrixSortBy: "order",
    lightbox: { items: [], idx: 0 },
    detailId: null,
    detailImgIdx: 0,
  };

  // ---------- Helpers ----------
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function esc(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function nl2br(str) {
    return esc(str).replace(/\n/g, "<br>");
  }

  function statusBadge(c) {
    const cls =
      c.status_code === "discontinued"
        ? "badge-discontinued"
        : c.status_code === "updated"
        ? "badge-updated"
        : "badge-active";
    return `<span class="badge ${cls}">${esc(c.status)}</span>`;
  }

  function adaptiveSuspBadge(c) {
    const tip = esc(c.adaptive_suspension_detail || c.adaptive_suspension_short || "");
    if (c.has_adaptive_suspension || c.adaptive_suspension_code === "standard") {
      return `<span class="badge badge-susp-std" title="${tip}">⚡ 電子懸吊標配</span>`;
    }
    if (c.adaptive_suspension_code === "optional") {
      return `<span class="badge badge-susp-opt" title="${tip}">⚡ 電子懸吊（選配）</span>`;
    }
    return `<span class="badge badge-susp-none" title="${tip}">無電子懸吊</span>`;
  }

  function fmtAdaptiveSuspShort(c) {
    return c.adaptive_suspension_short || (c.has_adaptive_suspension ? "標配電子懸吊" : "無");
  }

  function getCar(id) {
    return state.cars.find((c) => c.id === id);
  }

  function getAllImagesForCar(c) {
    const items = [];
    if (c.images?.photo) {
      items.push({ src: c.images.photo, label: `${c.brand} ${c.display_name}｜官方外觀圖`, shortLabel: "官方外觀", kind: "photo" });
    }
    if (c.images?.interior) {
      items.push({ src: c.images.interior, label: `${c.brand} ${c.display_name}｜官方座艙內裝`, shortLabel: "座艙內裝", kind: "interior" });
    }
    if (c.images?.dim_svg) {
      items.push({ src: c.images.dim_svg, label: `${c.brand} ${c.display_name}｜車身尺碼藍圖（${c.dimensions_text}）`, shortLabel: "車身尺碼圖", kind: "dim" });
    }
    return items;
  }

  function fmtDimsShort(c) {
    if (c.length_mm && c.width_mm && c.height_mm) {
      return `${c.length_mm}×${c.width_mm}×${c.height_mm} mm`;
    }
    return c.dimensions_text || "—";
  }

  function fmtPower(c) {
    if (c.horsepower_ps != null && c.torque_kgm != null) {
      return `${c.horsepower_ps} ps / ${c.torque_kgm} kg-m`;
    }
    return c.power_detail || "—";
  }

  function fmtPrice(c) {
    return c.price_wan != null ? `NT$${c.price_wan} 萬` : c.price_short || "—";
  }

  function fmtCargoPair(c) {
    const std = c.cargo_std_l != null ? `${c.cargo_std_l.toLocaleString()} L` : "—";
    const max = c.cargo_max_l != null ? `${c.cargo_max_l.toLocaleString()} L` : "—";
    if (c.cargo_std_l != null && c.cargo_max_l != null) {
      return `${std} ／ ${max}`;
    }
    return std;
  }

  function fmtCargoShort(c) {
    if (c.cargo_std_l != null && c.cargo_max_l != null) {
      return `標準 ${c.cargo_std_l.toLocaleString()} L ／ 傾倒 ${c.cargo_max_l.toLocaleString()} L`;
    }
    if (c.cargo_std_l != null) return `標準 ${c.cargo_std_l.toLocaleString()} L`;
    return "—";
  }

  function fmtTax(c) {
    return c.tax_annual_twd != null ? `NT$${c.tax_annual_twd.toLocaleString()}／年` : c.tax_detail || "—";
  }

  function saveCompareIds() {
    try {
      localStorage.setItem(STORAGE_COMPARE, JSON.stringify(state.compareIds));
    } catch (_) {}
  }

  // ---------- Live Pending Count & Cloud-Synced Notes (Matching Tent-compare) ----------
  function loadLocalNotes() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_USER_NOTES) || "{}");
      if (raw && typeof raw === "object") state.userNotes = raw;
      const tokens = JSON.parse(localStorage.getItem(STORAGE_NOTE_TOKENS) || "{}");
      if (tokens && typeof tokens === "object") state.noteTokens = tokens;
      state.nickname = localStorage.getItem(STORAGE_NICKNAME) || "";
    } catch (_) {}
  }

  function saveLocalNotes() {
    try {
      localStorage.setItem(STORAGE_USER_NOTES, JSON.stringify(state.userNotes));
      localStorage.setItem(STORAGE_NOTE_TOKENS, JSON.stringify(state.noteTokens));
      if (state.nickname) localStorage.setItem(STORAGE_NICKNAME, state.nickname);
    } catch (_) {}
  }

  async function fetchPendingCount() {
    const el = $("#header-pending-badge");
    if (!el) return;
    let count = null;

    if (NOTES_API_BASE) {
      try {
        const res = await fetch(`${NOTES_API_BASE}/api/requests?status=pending&t=${Date.now()}`);
        if (res.ok) {
          const data = await res.json();
          if (data && data.ok && Array.isArray(data.requests)) {
            count = data.requests.length;
          }
        }
      } catch (_) {}
    }

    // Fallback to open GitHub Issues queue if Cloudflare Worker is not yet deployed
    if (count === null) {
      try {
        const res = await fetch(
          `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/issues?labels=${ISSUE_LABEL}&state=open&per_page=30`
        );
        if (res.ok) {
          const issues = await res.json();
          if (Array.isArray(issues)) count = issues.length;
        }
      } catch (_) {}
    }

    const finalCount = count ?? 0;
    el.classList.toggle("has-pending", finalCount > 0);
    el.textContent = finalCount > 0 ? `⏳ 待加入 ${finalCount} 台` : "待加入 0 台";
  }

  async function fetchCloudNotes() {
    if (!NOTES_API_BASE) {
      state.notesCloudStatus = "offline";
      return;
    }
    try {
      const res = await fetch(`${NOTES_API_BASE}/api/notes?t=${Date.now()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data || !data.ok || typeof data.notes !== "object") {
        throw new Error("Invalid cloud notes response");
      }

      const merged = {};
      for (const [cid, arr] of Object.entries(data.notes || {})) {
        if (Array.isArray(arr)) {
          merged[cid] = arr.map((n) => ({ ...n, synced: true }));
        }
      }
      // Preserve any unsynced local notes
      for (const [cid, arr] of Object.entries(state.userNotes || {})) {
        if (!Array.isArray(arr)) continue;
        const localOnly = arr.filter((n) => !n.synced);
        if (localOnly.length) {
          merged[cid] = [...(merged[cid] || []), ...localOnly];
        }
      }
      state.userNotes = merged;
      state.notesCloudStatus = "online";
      saveLocalNotes();
      renderCatalog();
      if (state.activeView === "compare") renderCompare();
      if (state.detailId) openDetail(state.detailId);
    } catch (_) {
      state.notesCloudStatus = "offline";
      renderCatalog();
      if (state.detailId) openDetail(state.detailId);
    }
  }

  function parseBaseNotes(text, author) {
    if (!text || !text.trim()) return [];
    return text
      .split(/\n+/)
      .map((line) => line.replace(/^\d+\.\s*/, "").trim())
      .filter(Boolean)
      .map((line) => ({ author: author || "Stewen", text: line, isBase: true }));
  }

  function getCombinedNotes(c) {
    const baseAuthor = c.recommended_by || "Stewen";
    const basePros = parseBaseNotes(c.user_pros, baseAuthor);
    const baseCons = parseBaseNotes(c.user_cons, baseAuthor);
    const extras = state.userNotes[c.id] || [];
    const extraPros = extras.filter((n) => n.type === "pro");
    const extraCons = extras.filter((n) => n.type === "con");
    return {
      pros: [...basePros, ...extraPros],
      cons: [...baseCons, ...extraCons],
      extraCount: extras.length,
    };
  }

  function formatNotesPlain(items) {
    if (!items.length) return "（尚無筆記）";
    return items.map((n, i) => `${i + 1}. [${n.author}] ${n.text}`).join("\n");
  }

  function renderNotesAccordion(c, { twoCol = false, defaultOpen = false, scope = "card" } = {}) {
    const { pros, cons } = getCombinedNotes(c);
    const isOpen = scope === "detail" ? defaultOpen : !!state.openNotesCards[c.id];
    const draftType = state.noteDraftType[c.id] || "pro";
    const summaryCounts = `優點 ${pros.length}・缺點 ${cons.length}`;

    const renderList = (items, emptyTxt) => {
      if (!items.length) return `<li style="color:var(--ink-muted);font-size:0.76rem;">${emptyTxt}</li>`;
      return items
        .map((it) => {
          const canDelete = !it.isBase && (!it.synced || !!state.noteTokens[it.id]);
          return `
          <li class="note-entry">
            <span><span class="note-author-tag">${esc(it.author)}</span>${esc(it.text)}</span>
            ${canDelete ? `<button type="button" class="note-del-btn" data-del-note="${esc(c.id)}:${esc(it.id)}" title="刪除此筆記">×</button>` : ""}
          </li>`;
        })
        .join("");
    };

    const syncHint =
      state.notesCloudStatus === "online"
        ? "✓ 已連線雲端，送出後所有人同步可見"
        : state.notesCloudStatus === "loading"
        ? "連線雲端筆記中..."
        : "雲端 API 尚未啟用（目前暫存於此瀏覽器，啟用 Cloudflare Worker 後自動同步所有人）";

    return `
      <details class="notes-accordion" data-notes-acc="${esc(c.id)}" data-notes-scope="${scope}" ${isOpen ? "open" : ""}>
        <summary>
          <span>📝 優缺點筆記 <span style="font-weight:400;color:var(--ink-muted);">（${summaryCounts}）</span></span>
          <span style="display:inline-flex;align-items:center;gap:6px;">
            <span style="font-size:0.72rem;color:var(--pine);font-weight:600;">＋ 線上填寫</span>
            <span class="acc-chevron">▼</span>
          </span>
        </summary>
        <div class="notes-body">
          <div class="notes-cols ${twoCol ? "two-col" : ""}">
            <div class="notes-lane pros">
              <div class="notes-lane-title"><span>👍 優點（${pros.length}）</span></div>
              <ul class="notes-items">${renderList(pros, "尚無優點筆記，歡迎補充試乘心得")}</ul>
            </div>
            <div class="notes-lane cons">
              <div class="notes-lane-title"><span>👎 缺點（${cons.length}）</span></div>
              <ul class="notes-items">${renderList(cons, "尚無缺點筆記，歡迎補充考量重點")}</ul>
            </div>
          </div>

          <form class="note-form" data-note-form="${esc(c.id)}" data-note-scope="${scope}">
            <div class="note-form-top">
              <div class="note-type-seg">
                <button type="button" class="${draftType === "pro" ? "active-pro" : ""}" data-note-type="${esc(c.id)}:pro">👍 優點</button>
                <button type="button" class="${draftType === "con" ? "active-con" : ""}" data-note-type="${esc(c.id)}:con">👎 缺點</button>
              </div>
              <input
                type="text"
                name="author"
                class="note-input-sm"
                style="width:118px;"
                placeholder="你的暱稱 *"
                maxlength="24"
                value="${esc(state.nickname)}"
                required
              />
            </div>
            <div class="note-form-row">
              <input
                type="text"
                name="text"
                class="note-input-sm"
                style="flex:1;"
                placeholder="${draftType === "pro" ? "補充這台車的優點或試駕亮點..." : "補充這台車的缺點或養護考量..."}"
                maxlength="200"
                required
              />
              <button type="submit" class="btn btn-sm btn-primary">送出</button>
            </div>
            <div class="note-form-hint">
              <span>${syncHint}</span>
            </div>
          </form>
        </div>
      </details>`;
  }

  async function addNoteForCar(carId, type, author, text, scope) {
    const cleanAuthor = author.trim();
    const cleanText = text.trim();
    if (!cleanAuthor || !cleanText) return;
    state.nickname = cleanAuthor;
    const item = {
      id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type,
      author: cleanAuthor,
      text: cleanText,
      created_at: new Date().toISOString(),
      synced: false,
    };
    if (!state.userNotes[carId]) state.userNotes[carId] = [];
    state.userNotes[carId].push(item);
    state.openNotesCards[carId] = true;
    saveLocalNotes();

    renderCatalog();
    if (state.activeView === "compare") renderCompare();
    if (scope === "detail" && state.detailId === carId) openDetail(carId);

    if (NOTES_API_BASE) {
      try {
        const res = await fetch(`${NOTES_API_BASE}/api/notes/${encodeURIComponent(carId)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type, author: cleanAuthor, text: cleanText }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ok && data.note) {
            const arr = state.userNotes[carId] || [];
            const idx = arr.findIndex((n) => n.id === item.id);
            if (idx >= 0) {
              arr[idx] = { ...data.note, synced: true };
            }
            if (data.deleteToken) {
              state.noteTokens[data.note.id] = data.deleteToken;
            }
            state.notesCloudStatus = "online";
            saveLocalNotes();
            renderCatalog();
            if (state.activeView === "compare") renderCompare();
            if (scope === "detail" && state.detailId === carId) openDetail(carId);
          }
        }
      } catch (_) {}
    }
  }

  async function deleteUserNote(carId, noteId) {
    const arr = state.userNotes[carId];
    if (!arr) return;
    const target = arr.find((n) => n.id === noteId);
    if (!target) return;

    const delToken = state.noteTokens[noteId];
    if (target.synced && NOTES_API_BASE && delToken) {
      try {
        const res = await fetch(
          `${NOTES_API_BASE}/api/notes/${encodeURIComponent(carId)}/${encodeURIComponent(noteId)}`,
          {
            method: "DELETE",
            headers: { "X-Note-Token": delToken },
          }
        );
        if (!res.ok && res.status !== 404) {
          alert("刪除雲端筆記失敗，請稍後再試。");
          return;
        }
      } catch (_) {
        alert("目前無法連線雲端，暫時無法刪除此筆記。");
        return;
      }
    }

    state.userNotes[carId] = arr.filter((n) => n.id !== noteId);
    delete state.noteTokens[noteId];
    saveLocalNotes();
    renderCatalog();
    if (state.activeView === "compare") renderCompare();
    if (state.detailId === carId) openDetail(carId);
  }

  // ---------- Lightbox ----------
  function openLightbox(items, startIdx = 0) {
    if (!items || !items.length) return;
    state.lightbox = { items, idx: Math.max(0, Math.min(startIdx, items.length - 1)) };
    renderLightbox();
    $("#lightbox").classList.add("open");
    $("#lightbox").setAttribute("aria-hidden", "false");
  }

  function closeLightbox() {
    $("#lightbox").classList.remove("open");
    $("#lightbox").setAttribute("aria-hidden", "true");
  }

  function renderLightbox() {
    const { items, idx } = state.lightbox;
    const cur = items[idx];
    if (!cur) return;
    $("#lightbox-img").src = cur.src;
    $("#lightbox-img").alt = cur.label;
    $("#lightbox-caption").textContent = `${cur.label}（${idx + 1} / ${items.length}）`;
    $("#lightbox-controls").style.display = items.length > 1 ? "flex" : "none";
  }

  // ---------- View Switching ----------
  function switchView(view) {
    state.activeView = view;
    if (view === "compare" && state.compareIds.length < 2) {
      const defaults = (state.meta.default_compare_ids || state.cars.slice(0, 3).map((c) => c.id)).filter((id) => getCar(id));
      const merged = [...state.compareIds];
      defaults.forEach((id) => {
        if (merged.length < 3 && !merged.includes(id)) merged.push(id);
      });
      state.compareIds = merged;
      saveCompareIds();
      updateCounts();
      renderCatalog();
    }
    $$(".nav-tab").forEach((btn) => {
      const on = btn.dataset.view === view;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
    $$(".view-panel").forEach((p) => {
      p.classList.toggle("active", p.id === `view-${view}`);
    });
    if (view === "compare") renderCompare();
    if (view === "matrix") renderMatrix();
  }

  // ---------- Compare Selection ----------
  function toggleCompare(id) {
    const idx = state.compareIds.indexOf(id);
    if (idx >= 0) {
      state.compareIds.splice(idx, 1);
    } else {
      if (state.compareIds.length >= 4) {
        alert("並列比較最多支援同時比較 4 台車，請先移除其中一台。");
        return;
      }
      state.compareIds.push(id);
    }
    saveCompareIds();
    updateCounts();
    renderCatalog();
    if (state.activeView === "compare") renderCompare();
    if (state.activeView === "matrix") renderMatrix();
    if (state.detailId === id) updateDetailCompareBtn();
  }

  function updateCounts() {
    $("#count-catalog").textContent = state.cars.length;
    const cc = $("#count-compare");
    cc.textContent = state.compareIds.length;
    cc.style.display = state.compareIds.length > 0 ? "" : "none";
  }

  // ---------- Header & Category Pills ----------
  function renderHeader() {
    const m = state.meta;
    $("#header-meta").textContent = `共 ${state.cars.length} 台候選頂規車款・台灣總代理資料・最後更新：${m.updated_at || "—"}`;

    const cats = ["全部", ...Array.from(new Set(state.cars.map((c) => c.category)))];
    $("#category-pills").innerHTML = cats
      .map((cat) => `<button class="pill ${state.category === cat ? "active" : ""}" data-cat="${esc(cat)}" type="button">${esc(cat)}</button>`)
      .join("");
  }

  // ---------- Filtered & Sorted List ----------
  function sortCars(list, sortKey) {
    const sortMap = {
      newest: (a, b) => (b.order ?? 0) - (a.order ?? 0),
      order: (a, b) => (a.order ?? 99) - (b.order ?? 99),
      "price-asc": (a, b) => (a.price_wan ?? 9999) - (b.price_wan ?? 9999),
      "price-desc": (a, b) => (b.price_wan ?? -1) - (a.price_wan ?? -1),
      "hp-desc": (a, b) => (b.horsepower_ps ?? -1) - (a.horsepower_ps ?? -1),
      "torque-desc": (a, b) => (b.torque_kgm ?? -1) - (a.torque_kgm ?? -1),
      "mpg-desc": (a, b) => (b.fuel_economy_kml ?? -1) - (a.fuel_economy_kml ?? -1),
      "cargo-desc": (a, b) => (b.cargo_std_l ?? -1) - (a.cargo_std_l ?? -1),
      "cargo-max-desc": (a, b) => (b.cargo_max_l ?? -1) - (a.cargo_max_l ?? -1),
      "length-asc": (a, b) => (a.length_mm ?? 99999) - (b.length_mm ?? 99999),
    };
    return [...list].sort(sortMap[sortKey] || sortMap.order);
  }

  function getFilteredCars() {
    const q = state.search.trim().toLowerCase();
    const list = state.cars.filter((c) => {
      if (state.category !== "全部" && c.category !== state.category) return false;
      if (state.filters.adaptiveSusp && !c.has_adaptive_suspension) return false;
      if (state.filters.awd && !c.is_awd) return false;
      if (state.filters.hp280 && (c.horsepower_ps ?? 0) < 280) return false;
      if (state.filters.cam360 && !c.has_360_cam) return false;
      if (state.filters.activeOnly && c.status_code === "discontinued") return false;
      if (q) {
        const extraTxt = (state.userNotes[c.id] || []).map((n) => `${n.author} ${n.text}`).join(" ");
        const hay = [
          c.brand, c.brand_full, c.display_name, c.model, c.model_code,
          c.category, c.body_style, c.distributor, c.origin, c.engine_spec,
          c.transmission, c.drivetrain, c.adaptive_suspension_short,
          c.adaptive_suspension_detail, c.chassis_brakes, c.cargo_detail,
          c.cockpit_tech, c.safety_adas, c.user_pros, c.user_cons, c.notes,
          c.recommended_by, extraTxt,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return sortCars(list, state.sortBy);
  }

  // ---------- View 1: Catalog ----------
  function renderCatalog() {
    const list = getFilteredCars();
    $("#filter-summary").textContent = `顯示 ${list.length} / ${state.cars.length} 台候選車款`;

    if (!list.length) {
      $("#catalog-grid").innerHTML = `<div class="empty-state" style="grid-column:1/-1;">找不到符合篩選條件的車款，請調整關鍵字或條件。</div>`;
      return;
    }

    $("#catalog-grid").innerHTML = list
      .map((c) => {
        const hasInterior = !!c.images?.interior;
        let mode = state.cardMediaMode[c.id] || (state.filters.globalDim ? "dim" : "photo");
        if (mode === "interior" && !hasInterior) mode = "photo";
        const imgSrc =
          mode === "dim"
            ? c.images.dim_svg || c.images.photo
            : mode === "interior"
            ? c.images.interior || c.images.photo
            : c.images.photo || c.images.dim_svg;
        const isContain =
          mode === "dim" ||
          String(imgSrc).endsWith(".png") ||
          String(imgSrc).startsWith("data:image/svg");
        const imgClass = isContain ? "contain-photo" : "cover-photo";
        const isComp = state.compareIds.includes(c.id);
        const suspStyle = c.has_adaptive_suspension
          ? "color:#196336;"
          : c.adaptive_suspension_code === "optional"
          ? "color:#8f5610;"
          : "color:var(--ink-secondary);";

        return `
          <article class="tent-card ${isComp ? "is-compared" : ""}">
            <div class="card-media" data-zoom-car="${esc(c.id)}" data-zoom-mode="${mode}">
              <div class="media-status">
                ${statusBadge(c)}
              </div>
              <div class="media-toggle">
                <button type="button" class="${mode === "photo" ? "active" : ""}" data-card-mode="${esc(c.id)}:photo">外觀</button>
                ${hasInterior ? `<button type="button" class="${mode === "interior" ? "active" : ""}" data-card-mode="${esc(c.id)}:interior">內裝</button>` : ""}
                <button type="button" class="${mode === "dim" ? "active" : ""}" data-card-mode="${esc(c.id)}:dim">尺碼圖</button>
              </div>
              <img class="${imgClass}" src="${esc(imgSrc)}" alt="${esc(c.brand + " " + c.display_name)}" loading="lazy" />
              <span class="media-zoom-hint">${mode === "dim" ? "點圖放大尺碼圖" : mode === "interior" ? "點圖放大內裝圖" : "點圖放大檢視"}</span>
            </div>

            <div class="card-body">
              <div class="card-kicker">
                <span class="card-brand">${esc(c.brand)}</span>
                <span style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end;">
                  <span class="badge badge-recommender">${esc((c.origin || "進口").split("（")[0])}</span>
                  <span class="mono">${esc((c.model_code || "").split("・")[0])}</span>
                </span>
              </div>
              <h2 class="card-title">${esc(c.display_name)}</h2>

              <div class="card-tags">
                ${adaptiveSuspBadge(c)}
                <span class="badge badge-neutral">${esc(c.category)}</span>
                <span class="badge ${c.is_awd ? "badge-awd" : "badge-neutral"}">${c.is_awd ? "四輪驅動 AWD" : /rwd|後輪/i.test(c.drivetrain || "") ? "後輪驅動 RWD" : "前輪驅動 FWD"}</span>
                ${c.is_hybrid ? `<span class="badge badge-hybrid">油電 / 輕油電</span>` : ""}
                ${(c.horsepower_ps ?? 0) >= 280 ? `<span class="badge badge-power">🔥 ${c.horsepower_ps} ps</span>` : ""}
              </div>

              <div class="spec-mini-grid">
                <div class="spec-mini-item">
                  <span class="spec-mini-label">台灣建議售價（頂規）</span>
                  <span class="spec-mini-val mono" title="${esc(c.price_detail)}">${esc(fmtPrice(c))}</span>
                </div>
                <div class="spec-mini-item">
                  <span class="spec-mini-label">最大馬力 ／ 扭力</span>
                  <span class="spec-mini-val mono">${esc(fmtPower(c))}</span>
                </div>
                <div class="spec-mini-item">
                  <span class="spec-mini-label">電子懸吊（主動阻尼）</span>
                  <span class="spec-mini-val" style="${suspStyle}" title="${esc(c.adaptive_suspension_detail)}">${esc(fmtAdaptiveSuspShort(c))}</span>
                </div>
                <div class="spec-mini-item">
                  <span class="spec-mini-label">行李廂（標準 ／ 傾倒）</span>
                  <span class="spec-mini-val mono" title="${esc(c.cargo_detail)}">${esc(fmtCargoPair(c))}</span>
                </div>
                <div class="spec-mini-item">
                  <span class="spec-mini-label">車長 × 寬 × 高</span>
                  <span class="spec-mini-val mono">${esc(fmtDimsShort(c))}</span>
                </div>
                <div class="spec-mini-item">
                  <span class="spec-mini-label">平均油耗</span>
                  <span class="spec-mini-val mono">${c.fuel_economy_kml != null ? `${c.fuel_economy_kml} km/L` : "—"}</span>
                </div>
              </div>

              ${renderNotesAccordion(c, { twoCol: false, scope: "card" })}

              <div class="card-footer">
                <button class="btn btn-sm" type="button" data-open-detail="${esc(c.id)}">完整規格與圖庫</button>
                <button class="btn btn-sm ${isComp ? "btn-primary" : ""}" type="button" data-toggle-compare="${esc(c.id)}">
                  ${isComp ? "✓ 已加入比較" : "＋ 加入比較"}
                </button>
              </div>
            </div>
          </article>`;
      })
      .join("");
  }

  // ---------- View 2: Side-by-Side Comparison ----------
  function renderCompare() {
    const selected = state.compareIds.map(getCar).filter(Boolean);

    const slotsEl = $("#compare-slots");
    slotsEl.innerHTML = selected
      .map((c, i) => {
        const opts = state.cars
          .map((opt) => {
            const disabled = opt.id !== c.id && state.compareIds.includes(opt.id) ? "disabled" : "";
            return `<option value="${esc(opt.id)}" ${opt.id === c.id ? "selected" : ""} ${disabled}>${esc(opt.brand)} — ${esc(opt.display_name)}</option>`;
          })
          .join("");
        return `
          <div class="compare-slot">
            <span class="slot-num">${i + 1}</span>
            <select data-slot-index="${i}" aria-label="選擇比較車款 ${i + 1}">${opts}</select>
            ${selected.length > 2 ? `<button class="slot-remove" data-remove-slot="${i}" type="button" title="移除此欄">×</button>` : ""}
          </div>`;
      })
      .join("");

    $("#add-slot-btn").disabled = selected.length >= 4 || selected.length >= state.cars.length;

    if (selected.length < 2) {
      $("#compare-scale-wrap").innerHTML = "";
      $("#compare-table-wrap").innerHTML = `<div class="empty-state">請至少選擇 2 台車進行並列比較，或點選上方「快速比較組合」。</div>`;
      return;
    }

    // Visual Scale Comparison Bars (includes BOTH standard & folded cargo!)
    const metrics = [
      { key: "price_wan", label: "台灣建議售價 (萬)", unit: "萬", best: "min", bestLabel: "最親民" },
      { key: "horsepower_ps", label: "最大馬力 (ps)", unit: "ps", best: "max", bestLabel: "馬力王" },
      { key: "torque_kgm", label: "最大扭力 (kg-m)", unit: "kg-m", best: "max", bestLabel: "扭力王" },
      { key: "fuel_economy_kml", label: "平均油耗 (km/L)", unit: "km/L", best: "max", bestLabel: "最省油" },
      { key: "cargo_std_l", label: "行李廂標準容積 (L)", unit: "L", best: "max", bestLabel: "標準最能裝" },
      { key: "cargo_max_l", label: "後座傾倒最大容積 (L)", unit: "L", best: "max", bestLabel: "傾倒空間王" },
    ];

    $("#compare-scale-wrap").innerHTML = `
      <div class="scale-card">
        <h3>
          <span>核心性能、行李廂（標準與傾倒）及售價比例對照</span>
          <span style="font-size:0.78rem;font-weight:400;color:var(--ink-muted);">皆以台灣總代理官方頂規數據繪製</span>
        </h3>
        <div class="scale-grid">
          ${metrics
            .map((m) => {
              const vals = selected.map((c) => c[m.key]).filter((v) => typeof v === "number");
              const maxV = Math.max(...vals, 1);
              const bestV = vals.length ? (m.best === "min" ? Math.min(...vals) : Math.max(...vals)) : null;
              return `
                <div class="scale-metric">
                  <div class="scale-metric-title"><span>${m.label}</span></div>
                  ${selected
                    .map((c, idx) => {
                      const v = c[m.key];
                      const pct = typeof v === "number" ? Math.max(8, Math.round((v / maxV) * 100)) : 0;
                      const isBest = typeof v === "number" && v === bestV && vals.length > 1;
                      return `
                        <div class="scale-bar-row">
                          <div class="scale-bar-label">
                            <span class="scale-bar-name-wrap">
                              <span class="scale-bar-name">${esc(c.display_name.split("（")[0])}</span>${isBest ? `<span class="best-pill">${m.bestLabel}</span>` : ""}
                            </span>
                            <span class="mono">${v != null ? `${v.toLocaleString()} ${m.unit}` : "—"}</span>
                          </div>
                          <div class="scale-bar-track">
                            <div class="scale-bar-fill c${(idx % 4) + 1}" style="width:${pct}%"></div>
                          </div>
                        </div>`;
                    })
                    .join("")}
                </div>`;
            })
            .join("")}
        </div>
      </div>`;

    // Comparison Table Rows
    const sections = [
      {
        title: "一、圖庫、車身尺碼與行李廂空間",
        rows: [
          {
            label: "尺碼藍圖 ／ 座艙內裝",
            alwaysShow: true,
            render: (c) => {
              const hasInt = !!c.images?.interior;
              let mode = state.compareMediaMode[c.id] || "dim";
              if (mode === "interior" && !hasInt) mode = "dim";
              const src = mode === "interior" ? c.images.interior : c.images.dim_svg;
              const cap = mode === "interior" ? "官方座艙內裝" : `車身尺碼藍圖${c.wheelbase_mm ? `（軸距 ${c.wheelbase_mm} mm）` : ""}`;
              return `
                <div class="compare-dim-box">
                  <img class="compare-dim-img" src="${esc(src)}" alt="${esc(cap)}" data-zoom-car="${esc(c.id)}" data-zoom-mode="${mode}" />
                  <div style="font-size:0.75rem;color:var(--ink-muted);">${esc(cap)}</div>
                  <div class="compare-dim-tabs">
                    <button type="button" class="${mode === "dim" ? "active" : ""}" data-comp-media="${esc(c.id)}:dim">尺碼圖</button>
                    ${hasInt ? `<button type="button" class="${mode === "interior" ? "active" : ""}" data-comp-media="${esc(c.id)}:interior">座艙內裝</button>` : ""}
                  </div>
                </div>`;
            },
          },
          { label: "車長 × 寬 × 高（軸距）", key: "dimensions_text", mono: true },
          {
            label: "行李廂標準容積",
            value: (c) => (c.cargo_std_l != null ? `${c.cargo_std_l.toLocaleString()} L` : "—"),
            mono: true,
            highlightBest: "maxNum",
            numVal: (c) => c.cargo_std_l,
          },
          {
            label: "後座傾倒最大容積",
            value: (c) => (c.cargo_max_l != null ? `${c.cargo_max_l.toLocaleString()} L` : "—"),
            mono: true,
            highlightBest: "maxNum",
            numVal: (c) => c.cargo_max_l,
          },
          { label: "行李廂機能與細節", key: "cargo_detail" },
          {
            label: "空車重量",
            value: (c) => (c.weight_kg != null ? `${c.weight_kg.toLocaleString()} kg` : "—"),
            mono: true,
            highlightBest: "minNum",
            numVal: (c) => c.weight_kg,
          },
          {
            label: "最小迴轉半徑",
            value: (c) => (c.turning_radius_m != null ? `${c.turning_radius_m} m` : "—"),
            mono: true,
            highlightBest: "minNum",
            numVal: (c) => c.turning_radius_m,
          },
          { label: "油箱容量", value: (c) => (c.fuel_tank_l != null ? `${c.fuel_tank_l} L` : "—"), mono: true },
        ],
      },
      {
        title: "二、台灣總代理售價與稅賦",
        rows: [
          { label: "品牌 ／ 台灣總代理", value: (c) => `${c.brand}（${c.distributor}）` },
          { label: "年式與編成定位", key: "model_code" },
          { label: "販售狀態", render: (c) => statusBadge(c), rawVal: (c) => c.status },
          { label: "車身型式 ／ 產地", value: (c) => `${c.body_style}\n產地：${c.origin}` },
          {
            label: "台灣建議售價",
            key: "price_detail",
            highlightBest: "minNum",
            numVal: (c) => c.price_wan,
          },
          {
            label: "年度牌燃稅金",
            key: "tax_detail",
            highlightBest: "minNum",
            numVal: (c) => c.tax_annual_twd,
          },
        ],
      },
      {
        title: "三、動力、電子懸吊與底盤操控",
        rows: [
          {
            label: "電子懸吊（主動阻尼）",
            render: (c) =>
              `<div style="display:flex;flex-direction:column;gap:5px;">
                <div>${adaptiveSuspBadge(c)}</div>
                <div style="font-size:0.8rem;color:var(--ink-secondary);">${esc(c.adaptive_suspension_detail || c.adaptive_suspension_short || "—")}</div>
              </div>`,
            rawVal: (c) => `${c.adaptive_suspension_code}:${c.adaptive_suspension_short}`,
            highlightCond: (c) => !!c.has_adaptive_suspension,
          },
          { label: "引擎規格", key: "engine_spec" },
          { label: "排氣量", value: (c) => (c.displacement_cc ? `${c.displacement_cc.toLocaleString()} c.c.` : "—"), mono: true },
          {
            label: "最大馬力",
            value: (c) => (c.horsepower_ps ? `${c.horsepower_ps} ps` : "—"),
            mono: true,
            highlightBest: "maxNum",
            numVal: (c) => c.horsepower_ps,
          },
          {
            label: "最大扭力",
            value: (c) => (c.torque_kgm ? `${c.torque_kgm} kg-m` : "—"),
            mono: true,
            highlightBest: "maxNum",
            numVal: (c) => c.torque_kgm,
          },
          { label: "動力輸出轉速", key: "power_detail" },
          {
            label: "0–100 km/h 加速",
            key: "zero_to_hundred_text",
            mono: true,
            highlightBest: "minNum",
            numVal: (c) => c.zero_to_hundred_s,
          },
          { label: "變速箱", key: "transmission" },
          { label: "驅動方式", key: "drivetrain" },
          {
            label: "平均油耗與能效",
            key: "fuel_economy_detail",
            highlightBest: "maxNum",
            numVal: (c) => c.fuel_economy_kml,
          },
          { label: "底盤結構、差速器與煞車", key: "chassis_brakes" },
          { label: "輪胎與鋁圈規格", key: "tires_wheels" },
        ],
      },
      {
        title: "四、座艙科技與主被動安全",
        rows: [
          { label: "座艙、音響與座椅配備", key: "cockpit_tech" },
          {
            label: "SRS 輔助氣囊數",
            value: (c) => (c.airbags_count ? `${c.airbags_count} 具` : "—"),
            mono: true,
            highlightBest: "maxNum",
            numVal: (c) => c.airbags_count,
          },
          { label: "主被動安全與智駕輔助", key: "safety_adas" },
        ],
      },
      {
        title: "五、心得筆記與官方來源",
        rows: [
          { label: "優點筆記", value: (c) => formatNotesPlain(getCombinedNotes(c).pros) },
          { label: "缺點筆記", value: (c) => formatNotesPlain(getCombinedNotes(c).cons) },
          { label: "補充備註", key: "notes" },
          {
            label: "台灣總代理官方連結",
            alwaysShow: true,
            render: (c) =>
              `<div style="display:flex;flex-direction:column;gap:6px;">
                ${c.official_url ? `<a class="btn btn-sm" href="${esc(c.official_url)}" target="_blank" rel="noopener">台灣總代理官網 ↗</a>` : ""}
                ${c.ref_url && c.ref_url !== c.official_url ? `<a class="btn btn-sm" href="${esc(c.ref_url)}" target="_blank" rel="noopener">官方型錄 / 規配表 ↗</a>` : ""}
                <button class="btn btn-sm btn-ghost" type="button" data-open-detail="${esc(c.id)}">開啟完整規格表</button>
              </div>`,
          },
        ],
      },
    ];

    const thead = `
      <thead>
        <tr>
          <th class="row-label">規格項目</th>
          ${selected
            .map((c, idx) => {
              const photoSrc = c.images?.photo || c.images?.dim_svg || "";
              const isContain = String(photoSrc).endsWith(".png") || String(photoSrc).startsWith("data:image/svg");
              return `
            <th>
              <div class="compare-head-card">
                <img class="compare-head-photo ${isContain ? "" : "cover-photo"}" src="${esc(photoSrc)}" alt="${esc(c.display_name)}" data-zoom-car="${esc(c.id)}" data-zoom-mode="photo" />
                <div>
                  <div class="card-kicker">
                    <span class="card-brand">${esc(c.brand)}</span>
                    <span class="slot-num" style="width:19px;height:19px;font-size:0.7rem;">${idx + 1}</span>
                  </div>
                  <div style="font-size:0.95rem;font-weight:700;margin-top:2px;">${esc(c.display_name)}</div>
                  <div class="mono" style="font-size:0.8rem;color:var(--pine);font-weight:600;margin-top:2px;">${esc(fmtPrice(c))}</div>
                </div>
              </div>
            </th>`;
            })
            .join("")}
        </tr>
      </thead>`;

    let tbody = "<tbody>";
    sections.forEach((sec) => {
      const renderedRows = [];
      sec.rows.forEach((row) => {
        const rawVals = selected.map((c) => {
          if (row.rawVal) return row.rawVal(c);
          if (row.value) return row.value(c);
          if (row.key) return c[row.key] ?? "";
          return "";
        });
        const uniqueVals = new Set(rawVals.map((v) => String(v).trim()));
        const isDiff = uniqueVals.size > 1;
        if (state.diffOnly && !row.alwaysShow && !isDiff) return;

        let bestNum = null;
        if (row.highlightBest && row.numVal) {
          const nums = selected.map(row.numVal).filter((n) => typeof n === "number");
          if (nums.length > 1) {
            bestNum = row.highlightBest === "minNum" ? Math.min(...nums) : Math.max(...nums);
          }
        }

        renderedRows.push(`
          <tr class="${isDiff && !row.alwaysShow ? "diff-row" : ""}">
            <td class="row-label">${esc(row.label)}</td>
            ${selected
              .map((c, i) => {
                const isBest =
                  (bestNum !== null && row.numVal(c) === bestNum) ||
                  (typeof row.highlightCond === "function" && row.highlightCond(c));
                const content = row.render ? row.render(c) : nl2br(rawVals[i] || "—");
                return `<td class="${row.mono ? "mono" : ""} ${isBest ? "cell-highlight" : ""}">${content}</td>`;
              })
              .join("")}
          </tr>`);
      });

      if (renderedRows.length) {
        tbody += `<tr class="section-row"><td colspan="${selected.length + 1}">${esc(sec.title)}</td></tr>`;
        tbody += renderedRows.join("");
      }
    });
    tbody += "</tbody>";

    $("#compare-table-wrap").innerHTML = `<table class="compare-table">${thead}${tbody}</table>`;
  }

  // ---------- View 3: Vertical Full Spec List ----------
  function renderMatrix() {
    const list = sortCars(state.cars, state.matrixSortBy);

    $("#matrix-list").innerHTML = list
      .map((c) => {
        const isComp = state.compareIds.includes(c.id);
        const ccTxt = c.displacement_cc != null && !/c\.c\./i.test(c.engine_spec || "") ? `（${c.displacement_cc.toLocaleString()} c.c.）` : "";
        const wtTxt = c.weight_kg != null ? `｜空車重 ${c.weight_kg.toLocaleString()} kg` : "";
        const trTxt = c.turning_radius_m != null ? `｜最小迴轉半徑 ${c.turning_radius_m} m` : "";
        const tankTxt = c.fuel_tank_l != null ? `｜油箱 ${c.fuel_tank_l} L` : "";
        const rows = [
          ["台灣建議售價", c.price_detail],
          ["電子懸吊", `${fmtAdaptiveSuspShort(c)}\n${c.adaptive_suspension_detail || ""}`.trim()],
          ["行李廂（標準／傾倒）", `${fmtCargoShort(c)}\n${c.cargo_detail || ""}${tankTxt}`.trim()],
          ["車身型式／產地", `${c.body_style || c.category}｜產地：${c.origin || "—"}｜總代理：${c.distributor || "—"}`],
          ["引擎與動力", `${c.engine_spec || "—"}${ccTxt}\n${c.power_detail || "—"}`],
          ["0–100 km/h", c.zero_to_hundred_text, true],
          ["變速箱／驅動", `${c.transmission || "—"}｜${c.drivetrain || "—"}`],
          ["平均油耗", c.fuel_economy_detail],
          ["年度稅金", c.tax_detail],
          ["車身尺碼", `${c.dimensions_text || "—"}${wtTxt}${trTxt}`, true],
          ["底盤結構與煞車", c.chassis_brakes],
          ["輪胎與鋁圈", c.tires_wheels],
          ["座艙與科技配備", c.cockpit_tech],
          ["主被動安全", c.safety_adas],
          ["補充說明", c.notes],
        ];
        const photoSrc = c.images?.photo || c.images?.dim_svg || "";
        const isContain = String(photoSrc).endsWith(".png") || String(photoSrc).startsWith("data:image/svg");

        return `
          <article class="vspec-card">
            <div class="vspec-head">
              <div>
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
                  <span class="card-brand">${esc(c.brand)}</span>
                  <span class="mono" style="font-size:0.76rem;color:var(--ink-muted);">${esc(c.model_code)}</span>
                  ${statusBadge(c)}
                  ${adaptiveSuspBadge(c)}
                  <span class="badge badge-recommender">${esc(c.distributor)}</span>
                </div>
                <h3 style="margin:0;font-size:1.06rem;">${esc(c.display_name)} <span class="mono" style="font-size:0.9rem;color:var(--pine);margin-left:6px;">${esc(fmtPrice(c))}</span></h3>
              </div>
              <div class="vspec-head-actions">
                ${c.official_url ? `<a class="btn btn-sm" href="${esc(c.official_url)}" target="_blank" rel="noopener">台灣總代理官網 ↗</a>` : ""}
                ${c.ref_url && c.ref_url !== c.official_url ? `<a class="btn btn-sm" href="${esc(c.ref_url)}" target="_blank" rel="noopener">規配型錄 ↗</a>` : ""}
                <button class="btn btn-sm ${isComp ? "btn-primary" : ""}" type="button" data-toggle-compare="${esc(c.id)}">${isComp ? "✓ 已加入比較" : "＋ 加入比較"}</button>
              </div>
            </div>

            <div class="vspec-media-strip">
              <div class="vspec-thumb-box" data-zoom-car="${esc(c.id)}" data-zoom-mode="photo">
                <img class="vspec-thumb ${isContain ? "" : "cover-photo"}" src="${esc(photoSrc)}" alt="${esc(c.display_name)}" loading="lazy" />
                <span class="vspec-thumb-cap">🚘 官方外觀</span>
              </div>
              ${
                c.images?.interior
                  ? `<div class="vspec-thumb-box" data-zoom-car="${esc(c.id)}" data-zoom-mode="interior">
                      <img class="vspec-thumb cover-photo" src="${esc(c.images.interior)}" alt="${esc(c.display_name)} 內裝" loading="lazy" />
                      <span class="vspec-thumb-cap">🎛️ 座艙內裝</span>
                    </div>`
                  : ""
              }
              <div class="vspec-thumb-box" data-zoom-car="${esc(c.id)}" data-zoom-mode="dim">
                <img class="vspec-thumb" src="${esc(c.images.dim_svg)}" alt="${esc(c.display_name)} 尺碼藍圖" loading="lazy" />
                <span class="vspec-thumb-cap">📐 車身尺碼圖</span>
              </div>
            </div>

            <table class="vspec-table">
              <tbody>
                ${rows
                  .map(
                    ([label, val, isMono]) => `
                  <tr>
                    <th>${esc(label)}</th>
                    <td class="${isMono ? "mono" : ""}">${nl2br(val || "—")}</td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </article>`;
      })
      .join("");
  }

  // ---------- Detail Modal ----------
  function updateDetailCompareBtn() {
    const btn = $("#detail-compare-btn");
    const isComp = state.compareIds.includes(state.detailId);
    btn.textContent = isComp ? "✓ 已在比較清單" : "＋ 加入比較";
    btn.classList.toggle("btn-clay", isComp);
    btn.classList.toggle("btn-primary", !isComp);
  }

  function openDetail(id) {
    const c = getCar(id);
    if (!c) return;
    state.detailId = id;
    state.detailImgIdx = 0;

    $("#detail-kicker").innerHTML = `<span class="card-brand">${esc(c.brand_full)}</span> <span class="mono">${esc(c.model_code)}</span> ${statusBadge(c)} ${adaptiveSuspBadge(c)}`;
    $("#detail-title").textContent = `${c.display_name}（${fmtPrice(c)}）`;
    updateDetailCompareBtn();

    const imgs = getAllImagesForCar(c);
    const curImg = imgs[0];

    $("#detail-body").innerHTML = `
      <div class="detail-gallery">
        <div class="gallery-stage" id="detail-stage">
          <img id="detail-main-img" src="${esc(curImg?.src || "")}" alt="${esc(curImg?.label || "")}" />
        </div>
        <div class="gallery-caption">
          <span id="detail-img-caption">${esc(curImg?.label || "")}</span>
          <span>點圖全螢幕放大檢視</span>
        </div>
        <div class="gallery-tabs" id="detail-gallery-tabs">
          ${imgs
            .map(
              (im, idx) =>
                `<button type="button" class="pill ${idx === 0 ? "active" : ""}" data-detail-img="${idx}">${im.kind === "dim" ? "📐" : im.kind === "interior" ? "🎛️" : "🚘"} ${esc(im.shortLabel)}</button>`
            )
            .join("")}
        </div>
      </div>

      <div class="detail-spec-grid">
        <div class="spec-group">
          <h4>定位、售價與稅金</h4>
          <dl class="spec-dl">
            <dt>總代理</dt><dd>${esc(c.distributor || "—")}</dd>
            <dt>產地</dt><dd>${esc(c.origin || "—")}</dd>
            <dt>車身型式</dt><dd>${esc(c.body_style || c.category || "—")}</dd>
            <dt>建議售價</dt><dd>${esc(c.price_detail || "—")}</dd>
            <dt>年度稅金</dt><dd>${esc(c.tax_detail || "—")}</dd>
          </dl>
        </div>

        <div class="spec-group">
          <h4>動力與傳動性能</h4>
          <dl class="spec-dl">
            <dt>引擎規格</dt><dd>${esc(c.engine_spec || "—")}</dd>
            <dt>排氣量</dt><dd class="mono">${c.displacement_cc != null ? `${c.displacement_cc.toLocaleString()} c.c.` : "—"}</dd>
            <dt>馬力／扭力</dt><dd>${esc(c.power_detail || "—")}</dd>
            <dt>0–100 km/h</dt><dd class="mono">${esc(c.zero_to_hundred_text || "—")}</dd>
            <dt>變速箱</dt><dd>${esc(c.transmission || "—")}</dd>
            <dt>驅動方式</dt><dd>${esc(c.drivetrain || "—")}</dd>
            <dt>平均油耗</dt><dd>${esc(c.fuel_economy_detail || "—")}</dd>
          </dl>
        </div>

        <div class="spec-group">
          <h4>車身尺碼與行李廂空間</h4>
          <dl class="spec-dl">
            <dt>長×寬×高</dt><dd class="mono">${esc(c.dimensions_text || "—")}</dd>
            <dt>行李廂標準</dt><dd class="mono">${c.cargo_std_l != null ? `${c.cargo_std_l.toLocaleString()} L` : "—"}</dd>
            <dt>後座傾倒最大</dt><dd class="mono">${c.cargo_max_l != null ? `${c.cargo_max_l.toLocaleString()} L` : "—"}</dd>
            <dt>行李廂細節</dt><dd>${esc(c.cargo_detail || "—")}</dd>
            <dt>空車重量</dt><dd class="mono">${c.weight_kg != null ? `${c.weight_kg.toLocaleString()} kg` : "—"}</dd>
            <dt>迴轉半徑</dt><dd class="mono">${c.turning_radius_m != null ? `${c.turning_radius_m} m` : "—"}</dd>
            <dt>油箱容量</dt><dd class="mono">${c.fuel_tank_l != null ? `${c.fuel_tank_l} L` : "—"}</dd>
          </dl>
        </div>

        <div class="spec-group">
          <h4>電子懸吊、底盤、座艙與安全</h4>
          <dl class="spec-dl">
            <dt>電子懸吊</dt><dd>${adaptiveSuspBadge(c)}<div style="margin-top:4px;">${esc(c.adaptive_suspension_detail || "—")}</div></dd>
            <dt>底盤煞車</dt><dd>${esc(c.chassis_brakes || "—")}</dd>
            <dt>輪胎鋁圈</dt><dd>${esc(c.tires_wheels || "—")}</dd>
            <dt>座艙配備</dt><dd>${esc(c.cockpit_tech || "—")}</dd>
            <dt>主被動安全</dt><dd>${esc(c.safety_adas || "—")}</dd>
          </dl>
        </div>
      </div>

      ${renderNotesAccordion(c, { twoCol: true, defaultOpen: true, scope: "detail" })}

      ${
        c.features?.length
          ? `<div class="spec-group">
              <h4>頂規主要亮點</h4>
              <ul style="margin:0;padding-left:18px;font-size:0.85rem;display:flex;flex-direction:column;gap:4px;">
                ${c.features.map((f) => `<li>${esc(f)}</li>`).join("")}
              </ul>
            </div>`
          : ""
      }

      ${c.notes ? `<div class="spec-group"><h4>補充說明與市場狀態</h4><p style="margin:0;font-size:0.84rem;color:var(--ink-secondary);">${esc(c.notes)}</p></div>` : ""}

      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${c.official_url ? `<a class="btn btn-primary btn-sm" href="${esc(c.official_url)}" target="_blank" rel="noopener">前往台灣總代理官網 ↗</a>` : ""}
        ${c.ref_url && c.ref_url !== c.official_url ? `<a class="btn btn-sm" href="${esc(c.ref_url)}" target="_blank" rel="noopener">官方電子型錄 / 規配表 ↗</a>` : ""}
      </div>
    `;

    $("#detail-modal").classList.add("open");
    $("#detail-modal").setAttribute("aria-hidden", "false");
  }

  function closeDetail() {
    $("#detail-modal").classList.remove("open");
    $("#detail-modal").setAttribute("aria-hidden", "true");
    state.detailId = null;
  }

  // ---------- Exports & Markdown Copy ----------
  function copyMarkdownComparison() {
    const selected = state.compareIds.map(getCar).filter(Boolean);
    if (selected.length < 2) return;
    const rows = [
      ["項目", ...selected.map((c) => `${c.brand} ${c.display_name}`)],
      ["---", ...selected.map(() => "---")],
      ["販售狀態", ...selected.map((c) => c.status)],
      ["建議售價（頂規）", ...selected.map((c) => fmtPrice(c))],
      ["電子懸吊", ...selected.map((c) => fmtAdaptiveSuspShort(c))],
      ["車身型式／產地", ...selected.map((c) => `${c.category}／${(c.origin || "").split("（")[0]}`)],
      ["排氣量", ...selected.map((c) => (c.displacement_cc != null ? `${c.displacement_cc.toLocaleString()} c.c.` : "—"))],
      ["最大馬力／扭力", ...selected.map((c) => fmtPower(c))],
      ["0–100 km/h", ...selected.map((c) => c.zero_to_hundred_text || "—")],
      ["變速箱", ...selected.map((c) => c.transmission || "—")],
      ["驅動方式", ...selected.map((c) => c.drivetrain || "—")],
      ["平均油耗", ...selected.map((c) => (c.fuel_economy_kml != null ? `${c.fuel_economy_kml} km/L` : "—"))],
      ["年度稅金", ...selected.map((c) => fmtTax(c))],
      ["車長×寬×高（軸距）", ...selected.map((c) => c.dimensions_text || "—")],
      ["空車重", ...selected.map((c) => (c.weight_kg != null ? `${c.weight_kg.toLocaleString()} kg` : "—"))],
      ["行李廂標準容積", ...selected.map((c) => (c.cargo_std_l != null ? `${c.cargo_std_l.toLocaleString()} L` : "—"))],
      ["後座傾倒最大容積", ...selected.map((c) => (c.cargo_max_l != null ? `${c.cargo_max_l.toLocaleString()} L` : "—"))],
      ["氣囊數", ...selected.map((c) => (c.airbags_count != null ? `${c.airbags_count} 具` : "—"))],
      ["台灣總代理官網", ...selected.map((c) => c.official_url || "—")],
    ];
    const md = rows.map((r) => `| ${r.map((cell) => String(cell).replace(/\|/g, "／").replace(/\n/g, " ")).join(" | ")} |`).join("\n");
    navigator.clipboard.writeText(md).then(() => {
      const btn = $("#copy-md-btn");
      const orig = btn.textContent;
      btn.textContent = "✓ 已複製 Markdown！";
      setTimeout(() => (btn.textContent = orig), 1800);
    });
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function exportCSV() {
    const headers = [
      "id", "品牌", "車款名稱（頂規）", "年式/代碼", "推薦人", "販售狀態", "車身型式", "台灣總代理", "產地",
      "建議售價(萬)", "售價明細", "電子懸吊", "電子懸吊明細", "動力型式", "引擎規格", "排氣量(c.c.)", "最大馬力(ps)", "最大扭力(kg-m)",
      "0-100(秒)", "變速箱", "驅動方式", "平均油耗(km/L)", "年度稅金(元)",
      "車長(mm)", "車寬(mm)", "車高(mm)", "軸距(mm)", "空車重(kg)", "迴轉半徑(m)",
      "行李廂標準(L)", "行李廂傾倒最大(L)", "行李廂明細", "底盤煞車", "輪胎鋁圈", "座艙配備", "主被動安全", "氣囊數",
      "優點筆記", "缺點筆記", "台灣總代理連結", "官方型錄連結",
    ];
    const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [headers.map(csvCell).join(",")];
    state.cars.forEach((c) => {
      const notes = getCombinedNotes(c);
      lines.push(
        [
          c.id, c.brand, c.display_name, c.model_code, c.recommended_by || "Stewen", c.status, c.category, c.distributor, c.origin,
          c.price_wan, c.price_detail, fmtAdaptiveSuspShort(c), c.adaptive_suspension_detail, c.powertrain_type, c.engine_spec, c.displacement_cc, c.horsepower_ps, c.torque_kgm,
          c.zero_to_hundred_s ?? "", c.transmission, c.drivetrain, c.fuel_economy_kml, c.tax_annual_twd,
          c.length_mm, c.width_mm, c.height_mm, c.wheelbase_mm, c.weight_kg, c.turning_radius_m,
          c.cargo_std_l, c.cargo_max_l, c.cargo_detail, c.chassis_brakes, c.tires_wheels, c.cockpit_tech, c.safety_adas, c.airbags_count,
          formatNotesPlain(notes.pros), formatNotesPlain(notes.cons), c.official_url, c.ref_url,
        ]
          .map(csvCell)
          .join(",")
      );
    });
    downloadFile("car-specs-tw.csv", "\uFEFF" + lines.join("\n"), "text/csv;charset=utf-8");
  }

  // ---------- Event Delegation ----------
  function bindEvents() {
    $$(".nav-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    $("#search-input").addEventListener("input", (e) => {
      state.search = e.target.value;
      renderCatalog();
    });
    $("#sort-select").addEventListener("change", (e) => {
      state.sortBy = e.target.value;
      renderCatalog();
    });
    $("#matrix-sort-select").addEventListener("change", (e) => {
      state.matrixSortBy = e.target.value;
      renderMatrix();
    });

    $("#feature-toggles").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter]");
      if (!btn) return;
      const key = btn.dataset.filter;
      state.filters[key] = !state.filters[key];
      btn.classList.toggle("toggle-active", state.filters[key]);
      if (key === "globalDim") state.cardMediaMode = {};
      renderCatalog();
    });

    $("#category-pills").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cat]");
      if (!btn) return;
      state.category = btn.dataset.cat;
      $$("#category-pills .pill").forEach((p) => p.classList.toggle("active", p.dataset.cat === state.category));
      renderCatalog();
    });

    document.addEventListener("click", (e) => {
      const modeBtn = e.target.closest("[data-card-mode]");
      if (modeBtn) {
        const [id, mode] = modeBtn.dataset.cardMode.split(":");
        state.cardMediaMode[id] = mode;
        renderCatalog();
        return;
      }

      const compBtn = e.target.closest("[data-toggle-compare]");
      if (compBtn) {
        toggleCompare(compBtn.dataset.toggleCompare);
        return;
      }

      const detailBtn = e.target.closest("[data-open-detail]");
      if (detailBtn) {
        openDetail(detailBtn.dataset.openDetail);
        return;
      }

      const zoomEl = e.target.closest("[data-zoom-car]");
      if (zoomEl) {
        const c = getCar(zoomEl.dataset.zoomCar);
        if (!c) return;
        const items = getAllImagesForCar(c);
        const mode = zoomEl.dataset.zoomMode || "photo";
        const idx = Math.max(0, items.findIndex((i) => i.kind === mode));
        openLightbox(items, idx);
        return;
      }

      const compMediaBtn = e.target.closest("[data-comp-media]");
      if (compMediaBtn) {
        const [id, mode] = compMediaBtn.dataset.compMedia.split(":");
        state.compareMediaMode[id] = mode;
        renderCompare();
        return;
      }

      const rmSlot = e.target.closest("[data-remove-slot]");
      if (rmSlot) {
        state.compareIds.splice(parseInt(rmSlot.dataset.removeSlot, 10), 1);
        saveCompareIds();
        updateCounts();
        renderCompare();
        renderCatalog();
        return;
      }

      const presetBtn = e.target.closest("[data-preset]");
      if (presetBtn) {
        const ids = presetBtn.dataset.preset.split(",").filter((id) => getCar(id));
        if (ids.length >= 2) {
          state.compareIds = ids;
          saveCompareIds();
          updateCounts();
          renderCompare();
          renderCatalog();
        }
        return;
      }

      const dImg = e.target.closest("[data-detail-img]");
      if (dImg && state.detailId) {
        const c = getCar(state.detailId);
        const imgs = getAllImagesForCar(c);
        const idx = parseInt(dImg.dataset.detailImg, 10) || 0;
        state.detailImgIdx = idx;
        $("#detail-main-img").src = imgs[idx].src;
        $("#detail-main-img").alt = imgs[idx].label;
        $("#detail-img-caption").textContent = imgs[idx].label;
        $$("#detail-gallery-tabs .pill").forEach((p, pi) => p.classList.toggle("active", pi === idx));
        return;
      }

      if (e.target.closest("#detail-stage") && state.detailId) {
        const c = getCar(state.detailId);
        openLightbox(getAllImagesForCar(c), state.detailImgIdx);
        return;
      }

      const typeBtn = e.target.closest("[data-note-type]");
      if (typeBtn) {
        const [cid, ntype] = typeBtn.dataset.noteType.split(":");
        state.noteDraftType[cid] = ntype;
        const form = typeBtn.closest("form");
        if (form) {
          form.querySelectorAll("[data-note-type]").forEach((b) => {
            const bt = b.dataset.noteType.split(":")[1];
            b.className = bt === ntype ? (ntype === "pro" ? "active-pro" : "active-con") : "";
          });
          const txtIn = form.querySelector('input[name="text"]');
          if (txtIn) txtIn.placeholder = ntype === "pro" ? "補充這台車的優點或試駕亮點..." : "補充這台車的缺點或養護考量...";
        }
        return;
      }

      const delNoteBtn = e.target.closest("[data-del-note]");
      if (delNoteBtn) {
        const [cid, nid] = delNoteBtn.dataset.delNote.split(":");
        deleteUserNote(cid, nid);
        return;
      }
    });

    document.addEventListener("toggle", (e) => {
      const det = e.target;
      if (det && det.matches && det.matches("details[data-notes-acc]") && det.dataset.notesScope === "card") {
        state.openNotesCards[det.dataset.notesAcc] = det.open;
      }
    }, true);

    document.addEventListener("submit", (e) => {
      const form = e.target.closest("form[data-note-form]");
      if (!form) return;
      e.preventDefault();
      const cid = form.dataset.noteForm;
      const scope = form.dataset.noteScope || "card";
      const type = state.noteDraftType[cid] || "pro";
      const author = form.querySelector('input[name="author"]')?.value || "";
      const text = form.querySelector('input[name="text"]')?.value || "";
      addNoteForCar(cid, type, author, text, scope);
    });

    $("#compare-slots").addEventListener("change", (e) => {
      const sel = e.target.closest("[data-slot-index]");
      if (!sel) return;
      const idx = parseInt(sel.dataset.slotIndex, 10);
      state.compareIds[idx] = sel.value;
      saveCompareIds();
      renderCompare();
      renderCatalog();
    });

    $("#add-slot-btn").addEventListener("click", () => {
      if (state.compareIds.length >= 4) return;
      const next = state.cars.find((c) => !state.compareIds.includes(c.id));
      if (next) {
        state.compareIds.push(next.id);
        saveCompareIds();
        updateCounts();
        renderCompare();
        renderCatalog();
      }
    });

    $("#diff-only-toggle").addEventListener("change", (e) => {
      state.diffOnly = e.target.checked;
      renderCompare();
    });

    $("#copy-md-btn").addEventListener("click", copyMarkdownComparison);
    $("#export-csv-btn").addEventListener("click", exportCSV);
    $("#export-json-btn").addEventListener("click", () => {
      downloadFile("cars-tw.json", JSON.stringify({ meta: state.meta, cars: state.cars }, null, 2), "application/json");
    });

    $("#detail-close").addEventListener("click", closeDetail);
    $("#detail-modal").addEventListener("click", (e) => {
      if (e.target === $("#detail-modal")) closeDetail();
    });
    $("#detail-compare-btn").addEventListener("click", () => {
      if (state.detailId) toggleCompare(state.detailId);
    });

    $("#header-go-compare").addEventListener("click", () => switchView("compare"));

    $("#lightbox-close").addEventListener("click", closeLightbox);
    $("#lightbox").addEventListener("click", (e) => {
      if (e.target === $("#lightbox")) closeLightbox();
    });
    $("#lightbox-prev").addEventListener("click", () => {
      const n = state.lightbox.items.length;
      state.lightbox.idx = (state.lightbox.idx - 1 + n) % n;
      renderLightbox();
    });
    $("#lightbox-next").addEventListener("click", () => {
      const n = state.lightbox.items.length;
      state.lightbox.idx = (state.lightbox.idx + 1) % n;
      renderLightbox();
    });

    document.addEventListener("keydown", (e) => {
      if ($("#lightbox").classList.contains("open")) {
        if (e.key === "Escape") closeLightbox();
        if (e.key === "ArrowLeft") $("#lightbox-prev").click();
        if (e.key === "ArrowRight") $("#lightbox-next").click();
      } else if ($("#detail-modal").classList.contains("open") && e.key === "Escape") {
        closeDetail();
      }
    });
  }

  function renderAll() {
    renderHeader();
    updateCounts();
    renderCatalog();
    if (state.activeView === "compare") renderCompare();
    if (state.activeView === "matrix") renderMatrix();
  }

  // ---------- Bootstrap ----------
  async function init() {
    let data = window.CAR_DATA || null;
    try {
      if (location.protocol.startsWith("http") && !window.__CAR_COMPARE_INLINE__) {
        const res = await fetch(`data/cars.json?t=${Date.now()}`);
        if (res.ok) data = await res.json();
      }
    } catch (_) {}

    if (!data || !data.cars) {
      $("#catalog-grid").innerHTML = `<div class="empty-state">無法載入車輛資料（data/cars.js）。</div>`;
      return;
    }

    state.meta = data.meta || {};
    state.cars = data.cars;
    loadLocalNotes();

    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_COMPARE) || "null");
    } catch (_) {}

    if (Array.isArray(saved) && saved.length > 0) {
      state.compareIds = saved.filter((id) => getCar(id)).slice(0, 4);
    } else {
      state.compareIds = [];
    }

    bindEvents();
    renderAll();
    fetchCloudNotes();
    fetchPendingCount();
  }

  init();
})();
