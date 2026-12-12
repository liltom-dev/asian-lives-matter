// Renders a case timeline from data/<case>.json.
// Usage: <main data-case="jie-cai-liang" data-root=".."> with #timeline, #search, #filters, #count, #sort.
(function () {
  const main = document.querySelector("[data-case]");
  if (!main) return;
  const slug = main.dataset.case;
  const root = main.dataset.root || ".";

  const els = {
    list: document.getElementById("timeline"),
    search: document.getElementById("search"),
    filters: document.getElementById("filters"),
    count: document.getElementById("count"),
    sort: document.getElementById("sort"),
    reviewed: document.getElementById("last-reviewed"),
  };

  const state = { entries: [], category: "all", q: "", newestFirst: false };

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtDate = (iso) => new Date(iso + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "long", day: "numeric", year: "numeric" });
  const idFor = (e, i) => `${e.date}-${i}`;

  function render() {
    const q = state.q.trim().toLowerCase();
    let rows = state.entries.filter((e) => {
      if (state.category !== "all" && e.category !== state.category) return false;
      if (!q) return true;
      const hay = [e.title, e.summary, e.category, ...(e.sources || []).map((s) => s.outlet + " " + s.title)].join(" ").toLowerCase();
      return hay.includes(q);
    });
    if (state.newestFirst) rows = rows.slice().reverse();

    els.count.textContent = `${rows.length} of ${state.entries.length} entries`;
    if (!rows.length) { els.list.innerHTML = `<li class="empty">No entries match.</li>`; return; }

    let lastDate = null, html = "";
    for (const e of rows) {
      if (e.date !== lastDate) { html += `<li class="day-label">${esc(fmtDate(e.date))}</li>`; lastDate = e.date; }
      const sources = (e.sources || []).map((s) =>
        `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.outlet)} — ${esc(s.title)}</a>${s.language && s.language !== "en" ? `<span class="lang">${esc(s.language)}</span>` : ""}</li>`).join("");
      html += `<li class="entry${e.upcoming ? " upcoming" : ""}" id="${esc(e._id)}">
        <div class="tags">
          <span class="tag">${esc(e.category)}</span>
          ${e.upcoming ? `<span class="tag upcoming">Scheduled</span>` : ""}
          ${e.time ? `<span>${esc(e.time)}</span>` : ""}
          <a class="anchor" href="#${esc(e._id)}" title="Link to this entry">#</a>
        </div>
        <h3>${esc(e.title)}</h3>
        <p>${esc(e.summary)}</p>
        <ul class="sources">${sources}</ul>
      </li>`;
    }
    els.list.innerHTML = html;
  }

  function buildFilters() {
    const cats = ["all", ...new Set(state.entries.map((e) => e.category))];
    els.filters.innerHTML = cats.map((c) => `<button class="chip" data-cat="${esc(c)}" aria-pressed="${c === state.category}">${esc(c === "all" ? "All" : c[0].toUpperCase() + c.slice(1))}</button>`).join("");
    els.filters.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-cat]"); if (!b) return;
      state.category = b.dataset.cat;
      els.filters.querySelectorAll(".chip").forEach((x) => x.setAttribute("aria-pressed", x === b));
      render();
    });
  }

  els.search.addEventListener("input", () => { state.q = els.search.value; render(); });
  els.sort.addEventListener("click", () => {
    state.newestFirst = !state.newestFirst;
    els.sort.textContent = state.newestFirst ? "Newest first ↓" : "Oldest first ↑";
    els.sort.setAttribute("aria-pressed", state.newestFirst);
    render();
  });

  fetch(`${root}/data/${slug}.json`, { cache: "no-cache" })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((data) => {
      // Stable chronological order: date, then file order (contributors can append anywhere).
      state.entries = data.entries
        .map((e, i) => ({ ...e, _i: i }))
        .sort((a, b) => a.date.localeCompare(b.date) || a._i - b._i);
      const perDay = {};
      state.entries.forEach((e) => { perDay[e.date] = (perDay[e.date] || 0) + 1; e._id = idFor(e, perDay[e.date]); });
      if (els.reviewed && data.last_reviewed) els.reviewed.textContent = fmtDate(data.last_reviewed);
      buildFilters();
      render();
      if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    })
    .catch(() => {
      els.list.innerHTML = `<li class="empty">Could not load the timeline. If you opened this file directly, run a local server instead (see README).</li>`;
    });
})();
