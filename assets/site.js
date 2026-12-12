// ── Site config: change this once after you create the GitHub repo. ──
window.SITE = {
  repo: "https://github.com/liltom-dev/asian-lives-matter",
};

// Fill every link that points into the repo, e.g. <a data-repo-path="/issues/new?template=news-submission.yml">
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-repo-path]").forEach((a) => {
    a.href = window.SITE.repo + a.dataset.repoPath;
  });
});
