// Case page: reads data/cases.json, picks ?case=<slug> (or the default case),
// then renders the case switcher, hero, stat cards, entry list and the
// horizontal scrubber bar fixed to the bottom of the page.
(function () {
  const main = document.querySelector("main[data-root]");
  if (!main) return;
  const root = main.dataset.root || ".";
  let slug = null, cases = [], caseInfo = null;
  const $ = (id) => document.getElementById(id);
  const els = { switcher: $("switcher"), hero: $("hero"), fund: $("fund"), stats: $("stats"), list: $("timeline"), search: $("search"), filters: $("filters"), count: $("count"), sort: $("sort"), reviewed: $("last-reviewed"), bar: $("tbar") };

  const DAY = 864e5;
  const CATS = {
    incident: "Incident", investigation: "Investigation", legal: "Legal", family: "Family",
    community: "Community", government: "Government", international: "International", media: "Media",
  };
  const CATS_ZH = {
    incident: "事件", investigation: "调查", legal: "司法", family: "家属",
    community: "社区", government: "政府", international: "国际", media: "媒体",
  };

  // Category colors — muted traditional Chinese colors that sit with the slate/gold palette.
  const CAT_COLORS = {
    incident: "#9b5a3c",       // 赭石 ochre
    investigation: "#5f7f6a",  // 竹青 bamboo green
    legal: "#2f4a68",          // 藏青 navy
    family: "#9b7a8f",         // 藕荷 lotus mauve
    community: "#b8923a",      // 菊黄 chrysanthemum gold
    government: "#6b7378",     // 苍灰 slate
    international: "#3f8582",  // 青碧 teal
    media: "#8c8a4b",          // 秋香 olive
  };
  const catColor = (c) => CAT_COLORS[c] || "#858c90";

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
      html += `<li class="entry${e.upcoming ? " upcoming" : ""}${e._k === state.current ? " current" : ""}" id="${esc(e._id)}" data-k="${e._k}" style="--cc:${catColor(e.category)}">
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
      `<button class="chip${c === "all" ? "" : " cchip"}" data-cat="${esc(c)}" aria-pressed="${c === state.category}" style="--cc:${catColor(c)}">${c === "all" ? "" : '<i class="cdot"></i>'}${esc(c === "all" ? T("All", "全部") : catLabel(c))}</button>`).join("");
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
      return `<div class="phase" style="left:${a * 100}%;width:${(b - a) * 100}%;--c:${esc(p.color || "#5c6468")}"><span>${esc(pick(p, "label"))}</span></div>`;
    }).join("");

    const ticks = state.entries.map((e) =>
      `<button class="tick${e.upcoming ? " up" : ""}" data-k="${e._k}" style="left:${xOf(e) * 100}%;--cc:${catColor(e.category)}" aria-label="${esc(fmtShort(e.date) + " · " + pick(e, "title"))}" tabindex="-1"></button>`).join("");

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

  // ── Switcher, hero, stats ──
  function renderSwitcher() {
    if (!els.switcher) return;
    els.switcher.innerHTML = cases.map((c) =>
      `<a class="pill${c.slug === slug ? " on" : ""}" role="tab" aria-selected="${c.slug === slug}" href="?case=${encodeURIComponent(c.slug)}">
        <span class="ico" aria-hidden="true">${esc(c.icon || "•")}</span>${esc(pick(c, "short") || pick(c, "name"))}
        <span class="n">${c._count != null ? c._count : ""}</span></a>`).join("") +
      `<a class="pill add" data-repo-path="/issues/new" href="${window.SITE ? window.SITE.repo + "/issues/new" : "contribute.html"}">+ ${T("Suggest a case", "推荐案件")}</a>`;
  }

  function renderHero() {
    if (!els.hero || !caseInfo) return;
    const meta = (zh() && caseInfo.meta_zh ? caseInfo.meta_zh : caseInfo.meta || []).map(esc).join('<span class="dot"></span>');
    const title = zh()
      ? `<span class="zh-name">${esc(caseInfo.name_zh || caseInfo.name)}</span>${caseInfo.name_zh && caseInfo.short && !caseInfo.name_zh.includes(caseInfo.short) ? ` <span style="color:var(--muted);font-weight:600">${esc(caseInfo.short)}</span>` : ""}`
      : esc(caseInfo.name);
    els.hero.innerHTML = `
      <div class="hero-main">
        <h1>${title}<span class="sub">${esc(pick(caseInfo, "headline_sub") || "")}</span></h1>
        <div class="meta">${meta}</div>
      </div>
      <p class="lede">${esc(pick(caseInfo, "lede") || "")}</p>`;
  }

  function renderFund() {
    if (!els.fund) return;
    const f = caseInfo && caseInfo.fundraiser;
    if (!f || !f.url) { els.fund.hidden = true; els.fund.innerHTML = ""; return; }
    const confirmed = (f.confirmed_by || []).map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.outlet)}</a>`).join(" · ");
    els.fund.hidden = false;
    els.fund.innerHTML = `
      <span class="fund-ico" aria-hidden="true">🤍</span>
      <div class="fund-body">
        <h2>${esc(pick(f, "title"))}<span class="by">${esc(pick(f, "byline") || "")}</span></h2>
        <div class="verified">✓ ${T("Confirmed by", "经媒体核实:")} ${confirmed} · ${T("This site doesn't handle donations; beware of copycat pages.", "本站不经手捐款,请警惕冒名募捐。")}</div>
      </div>
      <a class="btn-fund" href="${esc(f.url)}" target="_blank" rel="noopener noreferrer" title="${esc(pick(f, "note"))}">${T(`Donate on ${esc(f.platform || "the fundraiser")} ↗`, `前往 ${esc(f.platform || "募捐页面")} 捐款 ↗`)}</a>`;
  }

  function renderStats() {
    if (!els.stats) return;
    const E = state.entries;
    const srcs = E.flatMap((e) => e.sources || []);
    const outlets = new Set(srcs.map((s) => s.outlet));
    const first = E[0].date;
    const todayIso = new Date().toISOString().slice(0, 10);
    const daysSince = Math.max(0, Math.round((toDate(todayIso) - toDate(first)) / DAY));

    // Category split
    const catCount = {};
    E.forEach((e) => (catCount[e.category] = (catCount[e.category] || 0) + 1));
    const palette = ["#3a4044", "#b8923a", "#5c6468", "#858c90", "#8a6a1f", "#a8a49a", "#d6c08a", "#26292b"];
    const cats = Object.entries(catCount).sort((a, b) => b[1] - a[1]);
    const split = cats.map(([c, n], i) => `<i style="flex:${n};background:${catColor(c)}"></i>`).join("");
    const legend = cats.slice(0, 4).map(([c, n], i) => `<span style="--c:${catColor(c)}">${esc(catLabel(c))} <b class="num">${n}</b></span>`).join("");

    // Entries per day (activity bars)
    const perDay = [];
    for (let i = 0; i < bar.days; i++) {
      const iso = new Date(bar.start + i * DAY).toISOString().slice(0, 10);
      perDay.push(E.filter((e) => e.date === iso && !e.upcoming).length);
    }
    const max = Math.max(1, ...perDay);
    const bars = perDay.map((n) => `<i style="height:${Math.max(6, (n / max) * 100)}%;${n ? "" : "opacity:.18"}"></i>`).join("");

    // Language split of sources
    const en = srcs.filter((s) => (s.language || "en") === "en").length, zhN = srcs.length - en;

    // Next scheduled event
    const next = E.find((e) => e.upcoming && e.date >= todayIso);

    els.stats.innerHTML = `
      <div class="stat">
        <div class="k">${T("Timeline entries", "时间线条目")}</div>
        <div class="v blue">${E.length}<small>${T(`from ${outlets.size} outlets`, `来自 ${outlets.size} 家媒体`)}</small></div>
        <div class="split">${split}</div>
        <div class="legend">${legend}</div>
      </div>
      <div class="stat">
        <div class="k">${T("Days since the attack", "遇袭至今")}</div>
        <div class="v">${daysSince}<small>${T("days", "天")}</small></div>
        <div class="s">${T("since", "自")} <b>${esc(fmtShort(first))}</b> · ${T("entries per day", "每日条目")}</div>
        <div class="bars">${bars}</div>
      </div>
      <div class="stat">
        <div class="k">${T("Sources cited", "引用来源")}</div>
        <div class="v green">${srcs.length}</div>
        <div class="s">${T("links to published reporting", "条已发表报道的链接")}</div>
        <div class="split"><i style="flex:${en};background:#3a4044"></i><i style="flex:${zhN || 0.0001};background:#b8923a"></i></div>
        <div class="legend"><span style="--c:#3a4044">English <b class="num">${en}</b></span><span style="--c:#b8923a">中文 <b class="num">${zhN}</b></span></div>
      </div>
      <div class="stat">
        <div class="k">${next ? '<span class="live"></span>' : ""}${T("Next scheduled", "下一个日程")}</div>
        <div class="v">${next ? esc(fmtShort(next.date)) : "—"}</div>
        <div class="s">${next ? esc(pick(next, "title")) : T("No scheduled events yet", "暂无预定事件")}</div>
        <div class="s" style="margin-top:auto;color:var(--dim)">${esc(pick(caseInfo, "status") || "")}</div>
      </div>`;
  }

  function renderAll() {
    if (!state.data) return;
    if (els.reviewed && state.data.last_reviewed) els.reviewed.textContent = fmtLong(state.data.last_reviewed);
    renderSwitcher(); renderHero(); renderFund();
    buildFilters(); renderList(); buildBar(); renderStats();
  }
  window.addEventListener("langchange", renderAll);

  fetch(`${root}/data/cases.json`, { cache: "no-cache" })
    .then((r) => r.json())
    .then((idx) => {
      cases = idx.cases || [];
      const want = new URLSearchParams(location.search).get("case");
      caseInfo = cases.find((c) => c.slug === want) || cases.find((c) => c.slug === idx.default) || cases[0];
      slug = caseInfo.slug;
      const edit = $("edit-data");
      if (edit) edit.dataset.repoPath = `/edit/main/data/${slug}.json`;
      // Entry counts for the switcher pills
      Promise.all(cases.map((c) => c.slug === slug ? null : fetch(`${root}/data/${c.slug}.json`).then((r) => r.json()).then((d) => (c._count = d.entries.length)).catch(() => {})))
        .then(() => renderSwitcher());
      return fetch(`${root}/data/${slug}.json`, { cache: "no-cache" });
    })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((data) => {
      state.data = data;
      caseInfo._count = data.entries.length;
      // Stable chronological order: date, then file order (contributors can append anywhere).
      state.entries = data.entries
        .map((e, i) => ({ ...e, _i: i }))
        .sort((a, b) => a.date.localeCompare(b.date) || a._i - b._i);
      const perDay = {};
      state.entries.forEach((e, k) => { e._k = k; perDay[e.date] = (perDay[e.date] || 0) + 1; e._id = `${e.date}-${perDay[e.date]}`; });
      renderAll();
      const target = location.hash && document.getElementById(location.hash.slice(1));
      if (target) setCurrent(+target.dataset.k, { scroll: true, smooth: false });
      else { syncFromScroll(); if (state.current < 0 && state.entries.length) { state.current = 0; updateBar(); } }
    })
    .catch((err) => {
      console.error(err);
      els.list.innerHTML = `<li class="empty">${T("Could not load the timeline. If you opened this file directly, run a local server instead (see README).", "无法加载时间线。如果是直接打开的文件,请改用本地服务器(见 README)。")}</li>`;
    });
})();
