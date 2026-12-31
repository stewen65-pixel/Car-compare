(() => {
  const DATA = window.MARKET_DATA || { meta: {}, listings: [] };

  function getTodayTaipeiStr() {
    try {
      return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Taipei",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date());
    } catch {
      const now = new Date(Date.now() + 8 * 3600 * 1000);
      return now.toISOString().slice(0, 10);
    }
  }

  function parseYmdUtcMs(ymd) {
    const m = String(ymd || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function diffDays(fromYmd, toYmd) {
    const a = parseYmdUtcMs(fromYmd);
    const b = parseYmdUtcMs(toYmd);
    if (a == null || b == null) return null;
    return Math.max(0, Math.round((b - a) / 86400000));
  }

  let todayTaipei = getTodayTaipeiStr();

  const listings = (DATA.listings || []).map((item, idx) => {
    const recYear = parseInt((item.recorded_at || "2026").slice(0, 4), 10) || 2026;
    const age = Math.max(0, recYear - Number(item.year || recYear));
    const ageBin =
      age <= 1 ? "0-1年" :
      age === 2 ? "2年" :
      age === 3 ? "3年" :
      age === 4 ? "4年" :
      age === 5 ? "5年" : "6年以上";
    const residual = item.msrp_wan ? item.price_wan / item.msrp_wan : null;
    const annualDep = item.msrp_wan ? (item.msrp_wan - item.price_wan) / Math.max(1, age) : null;
    const annualKm = item.mileage_km != null ? Math.round(item.mileage_km / Math.max(1, age)) : null;
    const isDelisted =
      item.status === "已下架" ||
      item.status === "已售出" ||
      item.status === "已收訂" ||
      item.status === "已成交" ||
      Boolean(item.delisted_at);
    const origPrice =
      item.original_price_wan != null
        ? Number(item.original_price_wan)
        : item.previous_price_wan != null
          ? Number(item.previous_price_wan)
          : item.prev_price_wan != null
            ? Number(item.prev_price_wan)
            : null;
    const isPriceDrop = Boolean(
      item.price_dropped ||
      item.price_drop ||
      (origPrice != null && Number(item.price_wan) < origPrice)
    );
    const dropWan =
      item.price_drop_wan != null
        ? Number(item.price_drop_wan)
        : origPrice != null && Number(item.price_wan) < origPrice
          ? Number((origPrice - Number(item.price_wan)).toFixed(2))
          : null;
    const daysListed = isDelisted
      ? (item.delisted_at ? diffDays(item.recorded_at, item.delisted_at) : null)
      : diffDays(item.recorded_at, todayTaipei);
    return {
      ...item,
      _idx: idx,
      age,
      ageBin,
      residual,
      annualDep,
      annualKm,
      isDelisted,
      origPrice,
      isPriceDrop,
      dropWan,
      daysListed,
    };
  });

  function refreshDaysListed() {
    const nextToday = getTodayTaipeiStr();
    if (nextToday === todayTaipei) return false;
    todayTaipei = nextToday;
    listings.forEach((c) => {
      if (!c.isDelisted) {
        c.daysListed = diffDays(c.recorded_at, todayTaipei);
      }
    });
    return true;
  }

  const state = {
    view: "cards",
    query: "",
    model: "ALL",
    dealer: "ALL",
    sort: "default",
    priceDropOnly: false,
    hasMods: false,
    hasWarranty: false,
    recent3y: false,
    hideDelisted: false,
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const esc = (str) =>
    String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const fmtWan = (v) => {
    if (v == null || Number.isNaN(v)) return "-";
    return Number.isInteger(v) ? `${v} 萬` : `${Number(v.toFixed(2))} 萬`;
  };

  const fmtPct = (v) => (v == null || Number.isNaN(v) ? "-" : `${(v * 100).toFixed(1)}%`);
  const fmtKm = (v) => (v == null || Number.isNaN(v) ? "-" : `${Number(v).toLocaleString("zh-TW")} km`);

  function renderHeaderAndKpis() {
    const meta = DATA.meta || {};
    const totalScanned = (meta.dealerships || []).reduce((s, d) => s + (d.scanned || 0), 0);
    const activeListings = listings.filter((c) => !c.isDelisted);
    const delistedCount = listings.length - activeListings.length;
    const priceDropCount = listings.filter((c) => c.isPriceDrop && !c.isDelisted).length;

    $("#market-meta").textContent =
      `最後巡檢更新：${meta.updated_at || "-"}｜涵蓋 ${(meta.dealerships || []).length} 家車行（在庫 ${activeListings.length} 輛${delistedCount ? `・已下架保留 ${delistedCount} 輛` : ""}，累計掃描 ${totalScanned} 輛）`;
    $("#market-count-tab").textContent = listings.length;
    if (meta.sheet_url) {
      $("#sheet-link-btn").href = meta.sheet_url;
    }

    const moddedCount = activeListings.filter((c) => c.has_mods).length;
    const dealersWithCars = new Set(activeListings.map((c) => c.dealer)).size;

    $("#market-kpi-grid").innerHTML = `
      <div class="market-kpi">
        <div class="market-kpi-label">目前在庫 / 歷史已下架</div>
        <div class="market-kpi-val mono">${activeListings.length} <span class="market-kpi-unit">輛在庫</span>${delistedCount ? ` <span class="market-kpi-delisted">/ ${delistedCount} 下架</span>` : ""}</div>
        <div class="market-kpi-sub">${dealersWithCars} / ${(meta.dealerships || []).length} 家車行有現車</div>
      </div>
      <div class="market-kpi">
        <div class="market-kpi-label">降價中 / 精品改裝</div>
        <div class="market-kpi-val mono"><span style="color:${priceDropCount ? "var(--danger)" : "inherit"};">${priceDropCount}</span> / ${moddedCount} <span class="market-kpi-unit">輛</span></div>
        <div class="market-kpi-sub">降價車以紅字標示售價</div>
      </div>
    `;

    const zeroModels = meta.zero_inventory_models || [];
    if (zeroModels.length) {
      $("#market-zero-box").innerHTML = `
        <div class="market-zero-title">目前 ${(meta.dealerships || []).length} 家車行皆「0 輛在庫」的候選車款（排程持續盯盤中）：</div>
        <div class="market-zero-tags">
          ${zeroModels.map((m) => `<span class="zero-tag">${esc(m)}</span>`).join("")}
        </div>
      `;
    }
  }

  function renderPills() {
    const modelCounts = {};
    listings.forEach((c) => {
      modelCounts[c.candidate_model] = (modelCounts[c.candidate_model] || 0) + 1;
    });
    const modelOrder = Object.keys(modelCounts);
    $("#market-model-pills").innerHTML = [
      `<button class="pill ${state.model === "ALL" ? "active" : ""}" data-model="ALL" type="button">全部車款 (${listings.length})</button>`,
      ...modelOrder.map(
        (m) =>
          `<button class="pill ${state.model === m ? "active" : ""}" data-model="${esc(m)}" type="button">${esc(m)} (${modelCounts[m]})</button>`
      ),
    ].join("");

    const dealerCounts = {};
    listings.forEach((c) => {
      dealerCounts[c.dealer] = (dealerCounts[c.dealer] || 0) + 1;
    });
    const dealers = (DATA.meta?.dealerships || []).map((d) => d.name);
    $("#market-dealer-pills").innerHTML = [
      `<button class="pill ${state.dealer === "ALL" ? "active" : ""}" data-dealer="ALL" type="button">全部車行</button>`,
      ...dealers.map(
        (d) =>
          `<button class="pill ${state.dealer === d ? "active" : ""}" data-dealer="${esc(d)}" type="button">${esc(d)} (${dealerCounts[d] || 0})</button>`
      ),
    ].join("");
  }

  function getFilteredListings() {
    const q = state.query.trim().toLowerCase();
    let arr = listings.filter((c) => {
      if (state.model !== "ALL" && c.candidate_model !== state.model) return false;
      if (state.dealer !== "ALL" && c.dealer !== state.dealer) return false;
      if (state.priceDropOnly && !c.isPriceDrop) return false;
      if (state.hasMods && !c.has_mods) return false;
      if (state.hasWarranty && !c.has_warranty) return false;
      if (state.recent3y && c.year < 2023) return false;
      if (state.hideDelisted && c.isDelisted) return false;
      if (q) {
        const hay = `${c.dealer} ${c.candidate_model} ${c.trim} ${c.year} ${c.color} ${c.condition} ${c.mods} ${c.status}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.sort === "default") arr.sort((a, b) => String(b.recorded_at || "").localeCompare(String(a.recorded_at || "")) || b._idx - a._idx);
    else if (state.sort === "days-asc") arr.sort((a, b) => (a.daysListed ?? 99999) - (b.daysListed ?? 99999) || b._idx - a._idx);
    else if (state.sort === "days-desc") arr.sort((a, b) => (b.daysListed ?? -1) - (a.daysListed ?? -1) || b._idx - a._idx);
    else if (state.sort === "price-asc") arr.sort((a, b) => a.price_wan - b.price_wan);
    else if (state.sort === "price-desc") arr.sort((a, b) => b.price_wan - a.price_wan);
    else if (state.sort === "year-desc") arr.sort((a, b) => b.year - a.year || a.price_wan - b.price_wan);
    else if (state.sort === "mileage-asc") arr.sort((a, b) => a.mileage_km - b.mileage_km);
    else if (state.sort === "residual-asc") arr.sort((a, b) => (a.residual ?? 9) - (b.residual ?? 9));
    else if (state.sort === "residual-desc") arr.sort((a, b) => (b.residual ?? -1) - (a.residual ?? -1));

    return arr;
  }

  function dealerBadgeClass(dealer) {
    if (dealer === "阿慈車庫") return "dealer-badge-twgc";
    if (dealer === "杰運汽車") return "dealer-badge-jwin";
    if (dealer === "兩千好車") return "dealer-badge-2000";
    if (dealer === "福川車業") return "dealer-badge-fulltrust";
    if (dealer === "鑫總汽車") return "dealer-badge-piopro";
    return "dealer-badge-ss";
  }

  function renderDaysBadge(c) {
    if (c.daysListed == null) return "";
    if (c.isDelisted) {
      const tip = c.delisted_at
        ? `收錄：${c.recorded_at} → 下架：${c.delisted_at}（下架後天數固定不變）`
        : `收錄：${c.recorded_at}（下架後天數固定不變）`;
      return `<span class="days-badge is-delisted mono" title="${esc(tip)}">⏱ 曾上架 ${c.daysListed} 天</span>`;
    }
    const cls =
      c.daysListed === 0 ? "is-today" :
      c.daysListed <= 6 ? "is-fresh" :
      c.daysListed >= 30 ? "is-aged" : "";
    const label = c.daysListed === 0 ? "🆕 今日上架" : `⏱ 已上架 ${c.daysListed} 天`;
    const tip = `收錄日期：${c.recorded_at}（依台灣時間每日自動更新）`;
    return `<span class="days-badge ${cls} mono" title="${esc(tip)}">${label}</span>`;
  }

  function delistedOverlayHtml(compact = false) {
    return `
      <div class="delisted-overlay ${compact ? "is-compact" : ""}" aria-label="已下架">
        <svg class="delisted-x" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <line x1="8" y1="8" x2="92" y2="92" stroke="#d92626" stroke-width="${compact ? "11" : "7.5"}" stroke-linecap="round" />
          <line x1="92" y1="8" x2="8" y2="92" stroke="#d92626" stroke-width="${compact ? "11" : "7.5"}" stroke-linecap="round" />
        </svg>
        <span class="delisted-stamp">已下架</span>
      </div>
    `;
  }

  function renderPriceBlock(c) {
    const priceClass = c.isPriceDrop ? "market-price mono is-price-drop" : "market-price mono";
    let subNote = c.price_note ? esc(c.price_note) : `參考新車約 ${c.msrp_wan} 萬`;
    if (c.isPriceDrop && c.origPrice != null) {
      subNote = `<span class="price-strike mono">原 ${esc(fmtWan(c.origPrice))}</span> <span class="price-drop-tag">↓ 降 ${esc(fmtWan(c.dropWan))}</span>`;
    } else if (c.isPriceDrop) {
      subNote = `<span class="price-drop-tag">🔻 已降價</span> ${subNote}`;
    }
    return `
      <div>
        <div class="${priceClass}">NT$${esc(fmtWan(c.price_wan))}</div>
        <div class="market-price-note">${subNote}</div>
      </div>
    `;
  }

  function renderCards(items) {
    const grid = $("#market-card-grid");
    if (!items.length) {
      grid.innerHTML = `<div class="market-empty">沒有符合目前篩選條件的車輛，試著放寬條件或切換其他車行。</div>`;
      return;
    }

    grid.innerHTML = items
      .map((c) => {
        const ageLabel = c.age === 0 ? "當年新古" : `${c.age} 年車`;
        const isLightColor = c.color_hex === "#f2f2ef";
        const imgSrc = c.image || c.image_source_url || "";
        return `
          <article class="market-card ${c.isDelisted ? "is-delisted" : ""}">
            ${
              imgSrc
                ? `<a class="market-photo-wrap" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer" title="${c.isDelisted ? "此車已下架（保留最後紀錄）" : "點擊前往車行原頁面查看"}">
                    <img class="market-photo" src="${esc(imgSrc)}" alt="${esc(c.trim)}" loading="lazy" />
                    ${c.isDelisted ? delistedOverlayHtml(false) : ""}
                    <span class="market-photo-badge dealer-badge ${dealerBadgeClass(c.dealer)}">${esc(c.dealer)}</span>
                    <span class="market-photo-age mono">${c.year} · ${ageLabel}</span>
                  </a>`
                : ""
            }

            <div class="market-card-body">
              <div class="market-card-top">
                <div class="market-badges">
                  ${imgSrc ? "" : `<span class="dealer-badge ${dealerBadgeClass(c.dealer)}">${esc(c.dealer)}</span><span class="age-badge mono">${c.year} · ${ageLabel}</span>`}
                  <span class="color-badge">
                    <span class="color-dot ${isLightColor ? "is-light" : ""}" style="background:${esc(c.color_hex || "#999")};"></span>
                    ${esc(c.color)}
                  </span>
                  ${renderDaysBadge(c)}
                  ${c.isDelisted ? `<span class="flag-delisted">已下架${c.delisted_at ? ` · ${esc(c.delisted_at)}` : ""}</span>` : ""}
                </div>
                <div class="market-flags">
                  ${c.isPriceDrop ? `<span class="flag-drop">🔻 降價</span>` : ""}
                  ${c.has_mods ? `<span class="flag-mod">✨ 改裝／選配</span>` : ""}
                  ${c.has_warranty ? `<span class="flag-warranty">🛡️ 保固中</span>` : ""}
                </div>
              </div>

              <div class="market-card-head">
                <div class="market-candidate-tag">${esc(c.candidate_model)}</div>
                <h3 class="market-card-title">${esc(c.trim)}</h3>
              </div>

              <div class="market-price-row">
                ${renderPriceBlock(c)}
                <div class="market-metrics">
                  <div class="metric-pill">
                    <span class="metric-k">殘值率</span>
                    <span class="metric-v mono">${fmtPct(c.residual)}</span>
                  </div>
                  <div class="metric-pill">
                    <span class="metric-k">里程</span>
                    <span class="metric-v mono">${fmtKm(c.mileage_km)}</span>
                  </div>
                </div>
              </div>

              <div class="market-detail-block">
                <div class="market-detail-row">
                  <span class="detail-label">車況</span>
                  <span class="detail-text">${esc(c.condition)}</span>
                </div>
                <div class="market-detail-row ${c.has_mods ? "is-mod-highlight" : ""}">
                  <span class="detail-label">${c.has_mods ? "改裝／選配" : "重點配備"}</span>
                  <span class="detail-text">${esc(c.mods)}</span>
                </div>
              </div>

              <div class="market-card-foot">
                <span class="market-rec-date mono">收錄：${esc(c.recorded_at)} · 年均 ${fmtKm(c.annualKm)}</span>
                <a class="btn btn-sm ${c.isDelisted ? "" : "btn-primary"}" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">
                  ${c.isDelisted ? "原連結（已下架）↗" : "前往車行原頁面 ↗"}
                </a>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderTable(items) {
    const tbody = $("#market-table-body");
    if (!items.length) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:28px;color:var(--ink-muted);">無符合條件的車輛</td></tr>`;
      return;
    }
    tbody.innerHTML = items
      .map((c) => {
        const imgSrc = c.image || c.image_source_url || "";
        return `
        <tr class="${c.isDelisted ? "is-delisted-row" : ""}">
          <td>
            <span class="dealer-badge ${dealerBadgeClass(c.dealer)}">${esc(c.dealer)}</span>
            ${c.daysListed != null ? `<div style="margin-top:4px;">${renderDaysBadge(c)}</div>` : ""}
            ${c.isDelisted ? `<div style="margin-top:4px;"><span class="flag-delisted">已下架</span></div>` : ""}
          </td>
          <td>
            <div class="market-table-car">
              ${
                imgSrc
                  ? `<a class="market-thumb-wrap" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">
                      <img class="market-thumb" src="${esc(imgSrc)}" alt="${esc(c.trim)}" loading="lazy" />
                      ${c.isDelisted ? delistedOverlayHtml(true) : ""}
                    </a>`
                  : ""
              }
              <div>
                <div style="font-size:0.75rem;color:var(--ink-muted);">${esc(c.candidate_model)}</div>
                <div style="font-weight:600;">${esc(c.trim)}</div>
              </div>
            </div>
          </td>
          <td class="mono">${c.year}<br><span style="font-size:0.75rem;color:var(--ink-muted);">${c.age === 0 ? "當年" : `${c.age}年`}</span></td>
          <td class="mono">
            <div class="${c.isPriceDrop ? "is-price-drop" : ""}" style="font-weight:700;color:${c.isPriceDrop ? "#d92626" : "var(--pine)"};">NT$${esc(fmtWan(c.price_wan))}</div>
            ${c.isPriceDrop && c.origPrice != null ? `<div style="font-size:0.72rem;"><span class="price-strike">${esc(fmtWan(c.origPrice))}</span> <span class="price-drop-tag">↓${esc(fmtWan(c.dropWan))}</span></div>` : ""}
          </td>
          <td class="mono">${fmtPct(c.residual)}</td>
          <td class="mono">${fmtKm(c.mileage_km)}</td>
          <td>${esc(c.color)}</td>
          <td style="max-width:340px;font-size:0.82rem;">
            <div>${esc(c.condition)}</div>
            ${c.has_mods ? `<div style="margin-top:4px;color:var(--clay);font-weight:600;">✨ ${esc(c.mods)}</div>` : `<div style="margin-top:2px;color:var(--ink-muted);">${esc(c.mods)}</div>`}
          </td>
          <td><a class="btn btn-sm" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${c.isDelisted ? "原頁 ↗" : "查看 ↗"}</a></td>
        </tr>
      `;
      })
      .join("");
  }

  function renderAnalytics() {
    const ageBins = ["0-1年", "2年", "3年", "4年", "5年", "6年以上"];
    const models = Array.from(new Set(listings.map((c) => c.candidate_model)));

    const ageHead = `
      <thead>
        <tr>
          <th>候選車款</th>
          <th>樣本數</th>
          ${ageBins.map((b) => `<th>${b}</th>`).join("")}
          <th>平均殘值率</th>
          <th>平均里程</th>
        </tr>
      </thead>
    `;
    const ageBody = models
      .map((m) => {
        const sub = listings.filter((c) => c.candidate_model === m);
        const avgRes = sub.reduce((s, c) => s + (c.residual || 0), 0) / sub.length;
        const avgKm = Math.round(sub.reduce((s, c) => s + c.mileage_km, 0) / sub.length);
        const binCells = ageBins
          .map((b) => {
            const inBin = sub.filter((c) => c.ageBin === b);
            if (!inBin.length) return `<td class="mono" style="color:var(--ink-muted);">-</td>`;
            const avgP = inBin.reduce((s, c) => s + c.price_wan, 0) / inBin.length;
            return `<td class="mono"><strong>${avgP.toFixed(1)}</strong><span style="font-size:0.72rem;color:var(--ink-muted);"> (${inBin.length})</span></td>`;
          })
          .join("");
        return `
          <tr>
            <td style="font-weight:600;">${esc(m)}</td>
            <td class="mono">${sub.length}</td>
            ${binCells}
            <td class="mono" style="font-weight:600;color:var(--pine);">${fmtPct(avgRes)}</td>
            <td class="mono">${fmtKm(avgKm)}</td>
          </tr>
        `;
      })
      .join("");
    $("#analytics-age-table").innerHTML = ageHead + `<tbody>${ageBody}</tbody>`;

    const overallRes = listings.reduce((s, c) => s + (c.residual || 0), 0) / (listings.length || 1);
    const dealers = (DATA.meta?.dealerships || []).map((d) => d.name);
    const dealerRows = dealers
      .map((d) => {
        const sub = listings.filter((c) => c.dealer === d);
        if (!sub.length) {
          return `<tr><td><span class="dealer-badge ${dealerBadgeClass(d)}">${esc(d)}</span></td><td class="mono">0</td><td colspan="5" style="color:var(--ink-muted);">目前無符合紀錄</td></tr>`;
        }
        const avgAge = sub.reduce((s, c) => s + c.age, 0) / sub.length;
        const avgPrice = sub.reduce((s, c) => s + c.price_wan, 0) / sub.length;
        const avgRes = sub.reduce((s, c) => s + (c.residual || 0), 0) / sub.length;
        const diff = avgRes - overallRes;
        const avgKm = Math.round(sub.reduce((s, c) => s + c.mileage_km, 0) / sub.length);
        const diffColor = diff > 0.02 ? "var(--clay)" : diff < -0.02 ? "var(--ok)" : "var(--ink-secondary)";
        const diffText = `${diff >= 0 ? "+" : ""}${(diff * 100).toFixed(1)}%`;
        return `
          <tr>
            <td><span class="dealer-badge ${dealerBadgeClass(d)}">${esc(d)}</span></td>
            <td class="mono">${sub.length}</td>
            <td class="mono">${avgAge.toFixed(1)} 年</td>
            <td class="mono">NT$${avgPrice.toFixed(1)} 萬</td>
            <td class="mono" style="font-weight:600;">${fmtPct(avgRes)}</td>
            <td class="mono" style="font-weight:700;color:${diffColor};">${diffText}</td>
            <td class="mono">${fmtKm(avgKm)}</td>
          </tr>
        `;
      })
      .join("");

    $("#analytics-dealer-table").innerHTML = `
      <thead>
        <tr>
          <th>車行</th>
          <th>樣本數</th>
          <th>平均車齡</th>
          <th>平均二手價</th>
          <th>平均殘值率</th>
          <th>相對全體殘值率差</th>
          <th>平均里程</th>
        </tr>
      </thead>
      <tbody>${dealerRows}</tbody>
    `;
  }

  function render() {
    const filtered = getFilteredListings();
    $("#market-filter-summary").textContent =
      filtered.length === listings.length
        ? `顯示全部 ${listings.length} 輛追蹤紀錄`
        : `篩選結果：${filtered.length} / ${listings.length} 輛追蹤紀錄`;
    renderCards(filtered);
    renderTable(filtered);
  }

  function bindEvents() {
    $$("[data-market-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.view = btn.dataset.marketView;
        $$("[data-market-view]").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("active", active);
          b.setAttribute("aria-selected", String(active));
        });
        ["cards", "table", "analytics"].forEach((v) => {
          $(`#mview-${v}`).classList.toggle("active", v === state.view);
        });
        $("#market-toolbar").style.display = state.view === "analytics" ? "none" : "";
      });
    });

    $("#market-search").addEventListener("input", (e) => {
      state.query = e.target.value;
      render();
    });

    $("#market-sort").addEventListener("change", (e) => {
      state.sort = e.target.value;
      render();
    });

    $("#market-model-pills").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-model]");
      if (!btn) return;
      state.model = btn.dataset.model;
      renderPills();
      render();
    });

    $("#market-dealer-pills").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-dealer]");
      if (!btn) return;
      state.dealer = btn.dataset.dealer;
      renderPills();
      render();
    });

    $("#market-feature-pills").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-mfilter]");
      if (!btn) return;
      const key = btn.dataset.mfilter;
      state[key] = !state[key];
      btn.classList.toggle("active", state[key]);
      render();
    });
  }

  function scheduleDailyRefresh() {
    setInterval(() => {
      if (refreshDaysListed()) {
        render();
      }
    }, 60 * 1000);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && refreshDaysListed()) {
        render();
      }
    });
  }

  renderHeaderAndKpis();
  renderPills();
  renderAnalytics();
  render();
  bindEvents();
  scheduleDailyRefresh();
})();
