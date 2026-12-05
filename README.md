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

54 chapters, planned at over 300 pages. The full map, with every chapter's question and summary, is in [`content/book.json`](content/book.json).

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
