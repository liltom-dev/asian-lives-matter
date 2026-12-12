// ── Site config ──
window.SITE = {
  repo: "https://github.com/liltom-dev/asian-lives-matter",
};

// ── Language: "en" | "zh" ──
// Each page sets <html data-lang> in an inline <head> script to avoid a flash.
// Static text uses pairs: <span data-l="en">…</span><span data-l="zh">…</span>
// Inputs use data-ph-en / data-ph-zh; <html data-title-en / data-title-zh> sets the tab title.
(function () {
  const html = document.documentElement;

  function save(lang) { try { localStorage.setItem("alm-lang", lang); } catch (e) {} }

  function apply(lang) {
    html.dataset.lang = lang;
    html.lang = lang === "zh" ? "zh-CN" : "en";
    const t = html.dataset["title" + (lang === "zh" ? "Zh" : "En")];
    if (t) document.title = t;
    document.querySelectorAll("[data-ph-en]").forEach((el) => {
      el.placeholder = lang === "zh" ? el.dataset.phZh : el.dataset.phEn;
      if (el.dataset.ariaEn) el.setAttribute("aria-label", lang === "zh" ? el.dataset.ariaZh : el.dataset.ariaEn);
    });
    document.querySelectorAll(".lang-toggle").forEach((b) => {
      b.setAttribute("aria-checked", lang === "zh" ? "true" : "false");
      b.title = lang === "zh" ? "Switch to English" : "切换到中文";
    });
    window.dispatchEvent(new CustomEvent("langchange", { detail: lang }));
  }

  window.SITE.lang = () => (html.dataset.lang === "zh" ? "zh" : "en");
  window.SITE.t = (en, zh) => (window.SITE.lang() === "zh" && zh ? zh : en);

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-repo-path]").forEach((a) => {
      a.href = window.SITE.repo + a.dataset.repoPath;
    });
    document.querySelectorAll(".lang-toggle").forEach((b) =>
      b.addEventListener("click", () => {
        const next = window.SITE.lang() === "zh" ? "en" : "zh";
        save(next);
        const u = new URL(location.href);
        if (u.searchParams.has("lang")) { u.searchParams.set("lang", next); history.replaceState(null, "", u); }
        apply(next);
      })
    );
    apply(window.SITE.lang());
  });
})();
