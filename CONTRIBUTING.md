# Contributing

Thank you for helping keep this record accurate and complete.

## Add a news entry

**With an AI agent (recommended):** give your coding agent this prompt, replacing the link:

> Read AGENTS.md in https://github.com/liltom-dev/asian-lives-matter, then add this news story to the Jacky Liang timeline the way it describes: <article link>. Write the title and summary in your own words in English and Chinese, cite the source, follow the editorial rules, run `node scripts/validate.mjs`, and open a pull request against main.

The full format and rules for agents are in [AGENTS.md](AGENTS.md).

**No coding:** open an issue with the **Submit a news link** form.

**Pull request:** edit `data/<case>.json` and add an object to `entries`. The order does not matter, because the site sorts by date.

```json
{
  "date": "YYYY-MM-DD",
  "category": "incident | investigation | legal | family | community | government | international | media",
  "title": "Short factual headline (max 120 chars)",
  "summary": "1–3 sentences in your own words (max 700 chars).",
  "sources": [
    { "outlet": "Outlet", "title": "Headline", "url": "https://…", "language": "en" }
  ]
}
```

Optional fields: `"time": "9:20 p.m."` and `"upcoming": true` for scheduled events. When a scheduled event happens, update the entry and remove `upcoming`.

Run `node scripts/validate.mjs` before you open the pull request. CI runs it too.

## Editorial rules

1. Every entry needs at least one source, from published reporting or an official statement.
2. Write in your own words. Do not paste article paragraphs.
3. Use "alleged" until a court decides, and describe charges as charges.
4. **Never name minor suspects**, even if some outlets have. Do not post private addresses or contact details.
5. Do not link to graphic footage.
6. Stay factual. Label analysis and opinion pieces with the `media` category.
7. If sources conflict, say so in the summary.

Maintainers may edit submissions to fit these rules.
