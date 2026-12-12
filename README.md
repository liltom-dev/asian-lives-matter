<div align="center">

<img src="assets/apple-touch-icon.png" width="96" alt="Candle icon">

# Asian Lives Matter

**A community-maintained, sourced news timeline of violence against Asian and Asian American people, and the response to it.**

![Languages](https://img.shields.io/badge/languages-English%20%7C%20%E4%B8%AD%E6%96%87-3a4044)
![Static site](https://img.shields.io/badge/site-static%20HTML-5c6468)
![Code license](https://img.shields.io/badge/code-MIT-b8923a)
![Content license](https://img.shields.io/badge/content-CC%20BY%204.0-b8923a)
![PRs welcome](https://img.shields.io/badge/PRs-welcome-4f6b58)

English | [中文](README_zh.md)

</div>

---

## About

When violence against Asian and Asian American people makes the news, the coverage spreads across dozens of outlets in several languages and is hard to follow over time. This project gathers it in one place, in order, with a source for every entry, in English and Chinese.

The first case is **Jie Cai "Jacky" Liang (梁杰财)**, a 42-year-old chef who was beaten on a Brooklyn subway platform on November 25, 2026, and died on December 4.

### Features

- **Case timelines** with search, category filters and a scrubber bar along the bottom of the page.
- **Bilingual**: every entry has English and Chinese text; switch with the `EN | 中文` toggle.
- **Every entry is sourced** and links to the original reporting.
- **Family fundraiser link** per case, shown only when confirmed by news reports.
- **Static site**: plain HTML, CSS, JavaScript and JSON. No build step, no dependencies.

## Contribute

Found reporting we're missing? Give your AI coding agent (Claude Code, Cursor, Codex…) this prompt, replacing the link:

```text
Read AGENTS.md in https://github.com/liltom-dev/asian-lives-matter, then add this news story to the Jacky Liang timeline the way it describes: <article link>

Write the title and summary in your own words in English and Chinese, cite the source, follow the editorial rules, run `node scripts/validate.mjs`, and open a pull request against main.
```

Every pull request goes through an automatic data check, an AI review against the editorial rules, and approval by a maintainer. Nothing is merged automatically.

No agent? [Submit a link with the issue form](../../issues/new?template=news-submission.yml), or edit `data/<case>.json` yourself. See [AGENTS.md](AGENTS.md) for the format and [CONTRIBUTING.md](CONTRIBUTING.md) for details.

### Editorial rules

- Every entry needs a published source: news reporting or an official statement.
- Summaries are written in our own words.
- Allegations stay allegations until a court decides.
- We never name minors who are suspects, and never publish private addresses or graphic footage.
- We stay neutral and note where sources disagree.

## Run it locally

The pages load JSON with `fetch`, so use a local server rather than opening the files directly:

```bash
python3 -m http.server 8000
# open http://localhost:8000
node scripts/validate.mjs   # check the data
```

## Project structure

```
index.html                  Case page: case bar, stats, timeline, scrubber bar (index.html?case=<slug>)
contribute.html             How to contribute (agent prompt, rules, review process)
about.html                  About and corrections
data/cases.json             Cases, hero text, default case, family fundraisers
data/<case>.json            Timeline entries and phases for one case   ← most contributions go here
assets/                     CSS, JavaScript, icons
scripts/validate.mjs        Data check (runs on every pull request)
AGENTS.md                   Instructions for contributing and reviewing agents
```

## Deploy

Live at **https://asianlivesmatter.news** (GitHub Pages, no build step). The `CNAME` file sets the custom domain. To deploy a fork, go to **Settings → Pages → Deploy from a branch**, then choose `main` and `/ (root)`.

## License

Code: MIT. Timeline summaries: CC BY 4.0. Linked articles belong to their publishers.
