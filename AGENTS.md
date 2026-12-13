# AGENTS.md — Asian Lives Matter

Instructions for AI agents that **add news** to this site, and for agents that **review** those pull requests.
Read this whole file before changing anything.

The site is a sourced, bilingual (English / 中文) news timeline of violence against Asian and Asian American
people. It is a static site with no build step. All timeline content lives in JSON under `data/`.

## Repository layout

```
data/cases.json            Cases shown in the case bar; hero text; optional family fundraiser
data/<case-slug>.json      One file per case: phases + timeline entries   ← you edit this
scripts/validate.mjs       Data check. Must pass before you open a PR
index.html                 Case page (index.html?case=<slug>)
assets/                    CSS / JS / icons. Do not edit when adding news
```

Current cases: `jie-cai-liang` (Jie Cai "Jacky" Liang · 梁杰财), `shao-ling-huang` (Shao Ling Huang · 黄邵玲), `jin-yu` (Jin Hua Yu · 余金花), `qin-angel-liang` (Qin "Angel" Liang). See `data/cases.json` for the full list.

## Adding a news entry (the usual task)

1. Read the article you were given. Confirm it is **published reporting or an official statement**
   (news outlet, court, police, government, the family's verified channels, organizers' official event page).
   Do not add rumors, unsourced social media posts, or reposts of other outlets when the original is available.
2. Open `data/<case-slug>.json`. Check the existing entries: if the same event is already there, **add your
   link to that entry's `sources`** instead of creating a duplicate.
3. Otherwise append a new object to `entries` (order does not matter; the site sorts by date):

```json
{
  "date": "YYYY-MM-DD",
  "time": "9:20 p.m.",
  "time_zh": "晚上9:20",
  "category": "legal",
  "title": "Short, factual headline (≤120 chars)",
  "title_zh": "简短、客观的中文标题",
  "summary": "1–3 sentences in your own words (≤700 chars).",
  "summary_zh": "用自己的话写的一到三句中文摘要。",
  "sources": [
    { "outlet": "Outlet name", "title": "Article headline", "url": "https://…", "language": "en" }
  ]
}
```

| Field | Rules |
|---|---|
| `date` | The day the **event happened** (local time where it happened), not the publish date. |
| `time` / `time_zh` | Optional. Only if the source gives it. |
| `category` | One of `incident`, `investigation`, `legal`, `family`, `community`, `government`, `international`, `media`. Use `media` for analysis/opinion pieces. |
| `title`, `summary` | Required. English. Neutral, factual, your own words. |
| `title_zh`, `summary_zh` | Expected. Faithful Simplified Chinese translation of the English (same facts, no additions). Use 梁杰财 for Jacky Liang. |
| `sources` | At least one. `language` is `en`, `zh`, etc. Keep the source's original headline. |
| `upcoming` | Optional `true` for scheduled future events (e.g. court dates). When the event has happened, remove it and update the text. |

4. Run the check and fix anything it reports:

```bash
node scripts/validate.mjs
```

5. Commit on a new branch and open a pull request against `main`:
   - Title: `Add: <date> <short headline>` (or `Update: …` / `Fix: …`)
   - Body: the source link(s), one line on what the entry says, and confirm each item in the
     checklist below.

## Editorial rules (non-negotiable)

- **Every entry needs a published source.** Every fact in the summary must be supported by a linked source.
- **Your own words.** Never paste sentences from the article. Quotes only if essential, under 15 words.
- **Allegations stay allegations** until a court decides. Describe charges as charges ("charged with",
  "allegedly", "prosecutors said").
- **Never name or picture minors who are suspects**, even if some outlets do. Never include anyone's home
  address, phone, or other private details.
- **No links to graphic footage** of attacks.
- **Neutral tone.** No opinions, no political advocacy, no speculation about motive. If sources disagree
  (ages, numbers, hate-crime status), say so in the summary rather than picking one.
- **Fundraisers**: do not add donation links to entries. Family fundraisers are configured in
  `data/cases.json` only by maintainers, and only when confirmed by news reports.

## Adding a new case

Open an issue first. A new case needs `data/<new-slug>.json` (copy the structure of an existing case,
including `phases`) and an entry in `data/cases.json` with `slug`, `name`, `name_zh`, `short`, `short_zh`,
`meta`, `meta_zh`, `lede`, `lede_zh`, `status`, `status_zh`.

## For reviewing agents

Review every pull request against this file and report findings as a PR review. Check:

1. **Validator** passes (`node scripts/validate.mjs`). Only `data/` files changed, unless the PR says otherwise.
2. **Sources are real and support the text.** Open each new URL. The outlet and headline match, the page is
   published reporting or an official statement, and every claim in `summary` / `summary_zh` appears in a source.
3. **Date** is the date the event happened, not the publish date.
4. **No copied prose** (long verbatim passages from the article).
   Suspects are referred to by age and role, not by name, in every case.
5. **No minors' names**, private addresses, or graphic-footage links anywhere in the diff.
6. **Neutral wording**: allegations framed as allegations; no opinion or advocacy.
7. **Chinese text** is a faithful translation of the English, with no added or missing facts.
8. **No duplicates**: if the event already exists, the source should be merged into that entry.

Recommend **approve**, **request changes** (list exact fixes), or **close** (spam, unsourced, harmful).
Never merge yourself: a human maintainer approves and merges.
