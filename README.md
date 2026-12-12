# Asian Lives Matter

This is a community-maintained, sourced news timeline of violence against Asian and Asian American people, and of the response to it.

The first case page is **Jie Cai "Jacky" Liang**, a 42-year-old chef who was beaten on a Brooklyn subway platform on November 25, 2026 and died on December 4.

It is a plain static site with no build step and no dependencies. GitHub Pages hosts it for free.

## Structure

```
index.html                  Case page: case switcher, stats, timeline, bottom scrubber bar
                            (index.html?case=<slug>; opens the default case from data/cases.json)
cases/jie-cai-liang.html    Redirect from the old case URL
contribute.html             How to contribute and the editorial rules
about.html                  About and corrections
data/cases.json             Cases in the switcher bar, hero text, default case
data/jie-cai-liang.json     Timeline entries for the case  ← most contributions go here
assets/                     CSS, the timeline renderer and site config
scripts/validate.mjs        Data checker (runs in CI on every pull request)
.github/                    Issue form for news links, PR template, CI workflow
```

## Set up (once)

1. Create a GitHub repo named `asian-lives-matter` and push these files.
2. In `assets/site.js`, set `repo` to your repo URL so the "Submit" and "Edit" buttons work.
3. Go to **Settings → Pages → Build and deployment**. Choose **Deploy from a branch**, then `main` and `/ (root)`.
4. The site goes live at `https://<user>.github.io/asian-lives-matter/`.
5. Recommended: go to **Settings → Branches** and protect `main`. Require a pull request review and the `Validate timeline data` check before merging. Every change is then reviewed by a maintainer.

## Preview locally

The pages load JSON with `fetch`, so they need a local server rather than opening the files directly:

```bash
python3 -m http.server 8000
# open http://localhost:8000
node scripts/validate.mjs   # check data before committing
```

## Contributing

See [contribute.html](contribute.html) or [CONTRIBUTING.md](CONTRIBUTING.md). In short:

- **Non-coders:** use the **Submit a news link** issue form.
- **Everyone else:** add an entry to `data/<case>.json` and open a pull request.

## License

Code: MIT. Timeline summaries: CC BY 4.0. Linked articles belong to their publishers.
