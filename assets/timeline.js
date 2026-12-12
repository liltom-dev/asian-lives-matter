// Renders a case timeline from data/<case>.json: the entry list plus a
// horizontal scrubber bar fixed to the bottom of the page.
// Page needs: <main data-case data-root>, #timeline, #search, #filters, #count, #sort, #tbar.
(function () {
  const main = document.querySelector("[data-case]");
  if (!main) return;
  const slug = main.dataset.case;
  const root = main.dataset.root || ".";
  const $ = (id) => document.getElementById(id);
  const els = { list: $("timeline"), search: $("search"), filters: $("filters"), count: $("count"), sort: $("sort"), reviewed: $("last-reviewed"), bar: $("tbar") };

  const DAY = 864e5;
  const CATS = {
    incident: "Incident", investigation: "Investigation", legal: "Legal", family: "Family",
    community: "Community", government: "Government", international: "International", media: "Media",
  };
  const CATS_ZH = {
    incident: "事件", investigation: "调查", legal: "司法", family: "家属",
    community: "社区", government: "政府", international: "国际", media: "媒体",
  };

  const state = { data: null, entries: [], category: "all", q: "", newestFirst: false, current: -1, playing: null, syncHold: 0 };

  const lang = () => (window.SITE && window.SITE.lang ? window.SITE.lang() : "en");
  const zh = () => lang() === "zh";
  const pick = (o, k) => (zh() && o[k + "_zh"] ? o[k + "_zh"] : o[k]);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const toDate = (iso) => new Date(iso + "T12:00:00");
  const locale = () => (zh() ? "zh-CN" : undefined);
  const fmtLong = (iso) => toDate(iso).toLocaleDateString(locale(), { weekday: "short", month: "long", day: "numeric", year: "numeric" });
  const fmtShort = (iso) => toDate(iso).toLocaleDateString(locale(), { month: "short", day: "numeric" });
  const catLabel = (c) => (zh() ? CATS_ZH[c] : CATS[c]) || c;
  const T = (en, zhs) => (zh() ? zhs : en);

  // ── Filtering ──
  function matches(e) {
    if (state.category !== "all" && e.category !== state.category) return false;
    const q = state.q.trim().toLowerCase();
    if (!q) return true;
    const hay = [e.title, e.title_zh, e.summary, e.summary_zh, e.category, CATS_ZH[e.category], ...(e.sources || []).map((s) => s.outlet + " " + s.title)].join(" ").toLowerCase();
    return hay.includes(q);
  }
  const visible = () => state.entries.filter(matches);

  // ── List ──
  function renderList() {
    let rows = visible();
    if (state.newestFirst) rows = rows.slice().reverse();
    els.count.textContent = T(`${rows.length} of ${state.entries.length} entries`, `共 ${state.entries.length} 条,显示 ${rows.length} 条`);
    els.sort.textContent = state.newestFirst ? T("Newest first ↓", "最新在前 ↓") : T("Oldest first ↑", "最早在前 ↑");
    if (!rows.length) { els.list.innerHTML = `<li class="empty">${T("No entries match.", "没有符合条件的条目。")}</li>`; return; }

    let lastDate = null, html = "";
    for (const e of rows) {
      if (e.date !== lastDate) { html += `<li class="day-label">${esc(fmtLong(e.date))}</li>`; lastDate = e.date; }
      const sources = (e.sources || []).map((s) =>
        `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.outlet)} — ${esc(s.title)}</a>${s.language && s.language !== "en" ? `<span class="lang">${esc(s.language)}</span>` : ""}</li>`).join("");
      const time = pick(e, "time");
      html += `<li class="entry${e.upcoming ? " upcoming" : ""}${e._k === state.current ? " current" : ""}" id="${esc(e._id)}" data-k="${e._k}">
        <div class="tags">
          <span class="tag cat-${esc(e.category)}">${esc(catLabel(e.category))}</span>
          ${e.upcoming ? `<span class="tag upcoming">${T("Scheduled", "预定")}</span>` : ""}
          ${time ? `<span>${esc(time)}</span>` : ""}
          <a class="anchor" href="#${esc(e._id)}" title="${T("Link to this entry", "链接到此条目")}">#</a>
        </div>
        <h3>${esc(pick(e, "title"))}</h3>
        <p>${esc(pick(e, "summary"))}</p>
        <ul class="sources">${sources}</ul>
      </li>`;
    }
    els.list.innerHTML = html;
  }

  function buildFilters() {
    const cats = ["all", ...new Set(state.entries.map((e) => e.category))];
    els.filters.innerHTML = cats.map((c) =>
      `<button class="chip" data-cat="${esc(c)}" aria-pressed="${c === state.category}">${esc(c === "all" ? T("All", "全部") : catLabel(c))}</button>`).join("");
  }

  // ── Horizontal bar ──
  const bar = { start: 0, days: 1 };
  const xOf = (e) => ((toDate(e.date) - bar.start) / DAY + e._frac) / bar.days; // 0..1

  function buildBar() {
    if (!els.bar) return;
    const d = state.data;
    const dates = state.entries.map((e) => e.date).sort();
    const first = (d.phases && d.phases[0] && d.phases[0].start) || dates[0];
    const lastPhase = d.phases && d.phases.length ? d.phases[d.phases.length - 1].end : dates[dates.length - 1];
    const last = [lastPhase, dates[dates.length - 1]].sort()[1];
    bar.start = toDate(first).getTime();
    bar.days = Math.round((toDate(last) - bar.start) / DAY) + 1;

    // Spread same-day entries across the day.
    const byDay = {};
    state.entries.forEach((e) => (byDay[e.date] = byDay[e.date] || []).push(e));
    Object.values(byDay).forEach((list) => list.forEach((e, i) => (e._frac = (i + 1) / (list.length + 1))));

    const phases = (d.phases || []).map((p) => {
      const a = (toDate(p.start) - bar.start) / DAY / bar.days;
      const b = ((toDate(p.end) - bar.start) / DAY + 1) / bar.days;
      return `<div class="phase" style="left:${a * 100}%;width:${(b - a) * 100}%;--c:${esc(p.color || "#b3261e")}"><span>${esc(pick(p, "label"))}</span></div>`;
    }).join("");

    const ticks = state.entries.map((e) =>
      `<button class="tick${e.upcoming ? " up" : ""}" data-k="${e._k}" style="left:${xOf(e) * 100}%" aria-label="${esc(fmtShort(e.date) + " · " + pick(e, "title"))}" tabindex="-1"></button>`).join("");

    const today = Date.now();
    const todayX = (today - bar.start) / DAY / bar.days;
    const todayMark = todayX > 0 && todayX < 1 ? `<div class="today" style="left:${todayX * 100}%"><span>${T("Today", "今天")}</span></div>` : "";

    els.bar.innerHTML = `
      <button class="tb-play" id="tb-play" aria-label="${T("Play", "播放")}">▶</button>
      <div class="tb-main">
        <div class="tb-tip" id="tb-tip"></div>
        <div class="tb-track" id="tb-track">${phases}${todayMark}${ticks}<div class="tb-head" id="tb-head"></div></div>
        <div class="tb-axis" id="tb-axis"></div>
      </div>
      <div class="tb-step">
        <button id="tb-prev" aria-label="${T("Previous event", "上一事件")}">‹</button>
        <span id="tb-date">—</span>
        <button id="tb-next" aria-label="${T("Next event", "下一事件")}">›</button>
      </div>`;

    renderAxis();
    wireBar();
    updateBar();
  }

  function renderAxis() {
    const axis = $("tb-axis");
    if (!axis) return;
    const w = axis.clientWidth || 600;
    const every = Math.max(1, Math.ceil((bar.days * 46) / w)); // ~46px per label
    let html = "";
    for (let i = 0; i < bar.days; i++) {
      const dt = new Date(bar.start + i * DAY);
      const iso = dt.toISOString().slice(0, 10);
      const isMonthStart = dt.getDate() === 1 || i === 0;
      if (i % every && !isMonthStart) continue;
      const label = isMonthStart ? fmtShort(iso) : String(dt.getDate());
      html += `<span class="${isMonthStart ? "m" : ""}" style="left:${((i + 0.5) / bar.days) * 100}%">${esc(label)}</span>`;
    }
    axis.innerHTML = html;
  }

  function updateBar() {
    if (!els.bar || !$("tb-head")) return;
    const vis = new Set(visible().map((e) => e._k));
    els.bar.querySelectorAll(".tick").forEach((t) => {
      const k = +t.dataset.k;
      t.classList.toggle("dim", !vis.has(k));
      t.classList.toggle("on", k === state.current);
    });
    const e = state.entries[state.current];
    const head = $("tb-head"), tip = $("tb-tip"), dateEl = $("tb-date");
    if (!e) { head.style.opacity = 0; tip.style.opacity = 0; dateEl.textContent = "—"; return; }
    const x = xOf(e) * 100;
    head.style.opacity = 1; head.style.left = x + "%";
    tip.style.opacity = 1;
    tip.textContent = `${fmtShort(e.date)} · ${pick(e, "title")}`;
    // Keep the tooltip inside the bar.
    const trackW = $("tb-track").clientWidth, tipW = tip.offsetWidth;
    const px = Math.min(Math.max((x / 100) * trackW - tipW / 2, 0), Math.max(trackW - tipW, 0));
    tip.style.left = px + "px";
    dateEl.textContent = fmtShort(e.date);
  }

  function setCurrent(k, { scroll = false, smooth = true } = {}) {
    if (k == null || k < 0) return;
    state.current = k;
    document.querySelectorAll(".entry.current").forEach((n) => n.classList.remove("current"));
    const node = document.querySelector(`.entry[data-k="${k}"]`);
    if (node) {
      node.classList.add("current");
      if (scroll) {
        state.syncHold = Date.now() + (smooth ? 1000 : 700);
        node.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "center" });
      }
    }
    updateBar();
  }

  function step(dir) {
    const vis = visible();
    if (!vis.length) return false;
    const i = vis.findIndex((e) => e._k === state.current);
    const next = i < 0 ? (dir > 0 ? 0 : vis.length - 1) : i + dir;
    if (next < 0 || next >= vis.length) return false;
    setCurrent(vis[next]._k, { scroll: true });
    return true;
  }

  function nearestToX(clientX) {
    const r = $("tb-track").getBoundingClientRect();
    const x = (clientX - r.left) / r.width;
    let best = null, bd = Infinity;
    for (const e of visible()) { const d = Math.abs(xOf(e) - x); if (d < bd) { bd = d; best = e; } }
    return best;
  }

  function play(on) {
    const btn = $("tb-play");
    if (state.playing) { clearInterval(state.playing); state.playing = null; }
    if (on) {
      const vis = visible();
      if (vis.length && vis[vis.length - 1]._k === state.current) setCurrent(vis[0]._k, { scroll: true });
      else if (state.current < 0) step(1);
      state.playing = setInterval(() => { if (!step(1)) play(false); }, 2400);
    }
    if (btn) { btn.textContent = on ? "❚❚" : "▶"; btn.setAttribute("aria-label", on ? T("Pause", "暂停") : T("Play", "播放")); btn.classList.toggle("on", !!on); }
  }

  function wireBar() {
    const track = $("tb-track");
    let dragging = false;
    track.addEventListener("pointerdown", (ev) => {
      dragging = true; track.setPointerCapture(ev.pointerId); play(false);
      const e = nearestToX(ev.clientX); if (e) setCurrent(e._k, { scroll: true, smooth: false });
    });
    track.addEventListener("pointermove", (ev) => {
      if (dragging) { const e = nearestToX(ev.clientX); if (e && e._k !== state.current) setCurrent(e._k, { scroll: true, smooth: false }); return; }
      const e = nearestToX(ev.clientX);
      track.title = e ? `${fmtShort(e.date)} · ${pick(e, "title")}` : "";
    });
    const end = () => { dragging = false; };
    track.addEventListener("pointerup", end);
    track.addEventListener("pointercancel", end);
    $("tb-prev").addEventListener("click", () => { play(false); step(-1); });
    $("tb-next").addEventListener("click", () => { play(false); step(1); });
    $("tb-play").addEventListener("click", () => play(!state.playing));
  }

  // Follow the page: the entry nearest 40% down the viewport becomes current.
  let ticking = false;
  function syncFromScroll() {
    ticking = false;
    if (Date.now() < state.syncHold) return;
    const line = window.innerHeight * 0.4;
    let best = null, bd = Infinity;
    document.querySelectorAll(".entry").forEach((n) => {
      const r = n.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const d = Math.abs((r.top + r.bottom) / 2 - line);
      if (d < bd) { bd = d; best = n; }
    });
    if (best && +best.dataset.k !== state.current) {
      state.current = +best.dataset.k;
      document.querySelectorAll(".entry.current").forEach((n) => n.classList.remove("current"));
      best.classList.add("current");
      updateBar();
    }
  }
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(syncFromScroll); } }, { passive: true });
  window.addEventListener("resize", () => { renderAxis(); updateBar(); });

  document.addEventListener("keydown", (ev) => {
    if (/input|textarea|select/i.test(ev.target.tagName) || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.key === "ArrowRight") { ev.preventDefault(); play(false); step(1); }
    else if (ev.key === "ArrowLeft") { ev.preventDefault(); play(false); step(-1); }
    else if (ev.key === " " && ev.target === document.body) { ev.preventDefault(); play(!state.playing); }
  });

  // ── Controls ──
  els.search.addEventListener("input", () => { state.q = els.search.value; renderList(); updateBar(); });
  els.sort.addEventListener("click", () => { state.newestFirst = !state.newestFirst; els.sort.setAttribute("aria-pressed", state.newestFirst); renderList(); });
  els.filters.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-cat]"); if (!b) return;
    state.category = b.dataset.cat;
    els.filters.querySelectorAll(".chip").forEach((x) => x.setAttribute("aria-pressed", x === b));
    renderList(); updateBar();
  });

  function renderAll() {
    if (!state.data) return;
    if (els.reviewed && state.data.last_reviewed) els.reviewed.textContent = fmtLong(state.data.last_reviewed);
    buildFilters(); renderList(); buildBar();
  }
  window.addEventListener("langchange", renderAll);

  fetch(`${root}/data/${slug}.json`, { cache: "no-cache" })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((data) => {
      state.data = data;
      // Stable chronological order: date, then file order (contributors can append anywhere).
      state.entries = data.entries
        .map((e, i) => ({ ...e, _i: i }))
        .sort((a, b) => a.date.localeCompare(b.date) || a._i - b._i);
      const perDay = {};
      state.entries.forEach((e, k) => { e._k = k; perDay[e.date] = (perDay[e.date] || 0) + 1; e._id = `${e.date}-${perDay[e.date]}`; });
      renderAll();
      const target = location.hash && document.getElementById(location.hash.slice(1));
      if (target) setCurrent(+target.dataset.k, { scroll: true, smooth: false });
      else syncFromScroll();
    })
    .catch(() => {
      els.list.innerHTML = `<li class="empty">${T("Could not load the timeline. If you opened this file directly, run a local server instead (see README).", "无法加载时间线。如果是直接打开的文件,请改用本地服务器(见 README)。")}</li>`;
    });
})();
