# Tired of Being

> *"I'm not tired of living. I'm tired of being alive."*

An open, evergreen book by **Sage Muchachos**: a curious field guide to why that sentence feels so true to so many people. It isn't a pep talk. Each chapter starts with a question, keeps research (**Evidence**) apart from interpretation (**Reading**), and ends with **street questions** you can ask strangers, friends, podcast guests or yourself.

**Read it online:** https://sagebeme.github.io/tired-of-being/

> If you're struggling right now, start with the [help page](content/pages/help.md). It lists crisis lines for many countries. This book never describes methods of self-harm.

## The seven phases

| # | Phase | The question |
|---|---|---|
| 1 | Naming It | What are people actually saying with this sentence? |
| 2 | The Machinery of Tired | What's going on inside a mind and body that has run out? |
| 3 | Why Exist at All? | What have the deepest thinkers said to someone tired of existing? |
| 4 | The World Is Heavy | How much of this tiredness is made by the world? |
| 5 | Different Minds | What's it like to be tired in a mind the world wasn't designed for? |
| 6 | Wanting It to Stop | What is the wish for relief asking for, and what answers it? |
| 7 | Stories We Tell | How do people turn the heaviest feelings into something shared? |

56 chapters, planned at about 369 pages. The full map, with every chapter's question and summary, is in [`content/book.json`](content/book.json).

**Progress:** 54 of 56 chapters are written, across all seven phases (about 420 pages; chapters ran longer than the 369 planned). Two Phase 7 chapters are still to come because only the author can write them: *The 2019 EP* (a track-by-track return to music made in 2019) and *Voices from the Street* (real answers to the street questions). The site's home page shows progress as a "battery" bar.

Chapters written by helper agents (Phases 2 to 7) were fact-checked before publishing: every named study, date and quote was checked against its source, and wrong ones were fixed or cut.

## What's in the repo

```
content/
  book.json          the map: phases, chapters, questions, ideas, status
  chapters/*.md      the written chapters (Markdown, readable right here on GitHub)
  posts/*.md         blog posts, one per phase opening
  pages/*.md         help, the Shelf (reading list), about
graphify-out/        knowledge graph linking every idea and source (graphify)
scripts/build.mjs    turns content/ into the website in _site/
scripts/check.mjs    checks: map, phase1, site, links, graph, live
site/style.css       the site's design
test/                unit tests for the build helpers
```

## Run it yourself

Needs Node 22 (see `.nvmrc`).

```sh
npm ci                     # install (one dependency: marked)
npm test                   # unit tests
npm run build              # build the site into _site/
npm run check              # verify the map, chapters, pages, links and graph
python -m http.server 8080 -d _site   # preview at http://localhost:8080
```

Pushing to `main` publishes the site with GitHub Actions (`.github/workflows/pages.yml`).

## The design

The colours come from suicide-prevention awareness ribbons, so the site doesn't look casual:

- **Teal and purple** (prevention, support, remembrance): the main colours and the ribbon stripe.
- **Yellow** (reaching out): the help link, the PAUSE boxes and the help band in every footer.
- **Orange** with yellow (World Suicide Prevention Day): accents.

Red and black are left out because they belong to veterans' awareness. The site has a **light and dark mode**: it follows your device setting, and the "Light mode" / "Dark mode" button in the menu overrides it (your choice is remembered in the browser).

## The knowledge graph

`graphify-out/` is a map of how the book's ideas, studies and sources connect, built with graphify (a Claude Code skill) from the files in `content/`. The site shows it at `/graph/`. After adding chapters, rebuild it with graphify (run on `content/`), then `npm run build` copies `graphify-out/graph.html` into the site and `node scripts/check.mjs graph` checks it.

## Writing a chapter

1. Find the chapter in `content/book.json` and note its `slug`.
2. Create `content/chapters/<slug>.md`. Don't repeat the title; the site adds it.
3. Use the four boxes as blockquotes:
   ```md
   > [!EVIDENCE]
   > What research found, with the source named.

   > [!READING]
   > Interpretation, clearly marked as such.

   > [!ASK]
   > A street question.

   > [!PAUSE]
   > A safety note, linking to [help](/help/).
   ```
4. End with `## Sources and further reading`.
5. Set the chapter's `status` to `"written"` in `book.json`, then `npm run build && npm run check`.

**Safety rules for every contributor:** never describe methods of suicide or self-harm, never present suicide as a solution, keep the help page linked, and label interpretation as interpretation.

## Contributing

Corrections, sources, and your own answers to street questions are welcome. Open an issue or a pull request.

## License

- **The book** (everything in `content/`, and the knowledge graph in `graphify-out/`) is © Sage Muchachos under [Creative Commons BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), full text in [`LICENSE`](LICENSE). You can share and adapt it, including quoting it in videos, podcasts and classes, as long as you credit Sage Muchachos, don't use it commercially, and share what you make under the same license.
- **The website code** (`scripts/`, `site/`, `test/`, `.github/`) is under the [MIT License](LICENSE-CODE).

Studies and books cited in the chapters belong to their own authors; the book quotes them briefly and links to the sources.
