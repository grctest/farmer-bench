# ux_playwright

Playwright specs constructed from [`../gameplay_ux_prompts/`](../gameplay_ux_prompts/)
- one spec per prompt, mirroring the prompt library's folder shape - and
informed by every analysis of that prompt.

Each spec combines three sources:

- **The prompt** (`gameplay_ux_prompts/`) is the concept. Every test title is
  one of its acceptance criteria, copied verbatim and enforced by the
  structural checker.
- **The UX report** (`gameplay_ux_reports/`) is the state-of-the-dashboard
  analysis, quoted in each spec's `Analysis (...)` header and used to assert
  the surfaces it verified before marking a gap.
- **The deep analysis results** (`prompt_results/`, resolved per prompt by
  `support/results.ts`) are the gate-by-gate engine audits, summarized in each
  spec's `Results (...)` header and used for engine-authority checks and
  finding-id-cited gap markers.

The three criteria almost every prompt repeats ("no JSON or tool names", a
preview before an expensive action is confirmed, a result in the journal) are
real, reusable checks in [`support/fixtures.ts`](support/fixtures.ts). Every
other criterion gets its own test: it verifies the promise when the surface
exists, or asserts the ideal behaviour under `test.fail(true, 'gap: ...')` -
a ratchet that turns red the day the gap is fixed and the marker must go.

The specs run against Guided Farm (`/game`) served by the Elysia app, on an
isolated data directory.

## Commands

```bash
# from this folder; @playwright/test is expected in node_modules
bun run generate    # rewrite specs from the prompt library (after it changes)
bun run check       # structural check + typecheck
bun run e2e         # run the suite (not requested yet)

# one parsed prompt, while writing specs by hand
bun run parse-prompt scenario-prompts/01-chicken-farmer.md
```

`scripts/check-specs.ts` proves the mirror without a browser: every prompt has
its spec at the same relative path, no spec exists without a prompt, every spec
imports its prompt and calls `sharedChecks()`, and every stub matches an
acceptance criterion exactly.

## Layout

- `playwright.config.ts` - web server (Elysia on 127.0.0.1:4310), single worker.
- `support/prompts.ts` - parses prompt markdown into title, Guided Farm
  surfaces and acceptance criteria.
- `support/reports.ts` - parses UX reports (verdict, evidence refs, gaps).
- `support/results.ts` - resolves each prompt to its `prompt_results/` folder
  by token overlap, since that tree predates the prompt library's naming.
- `support/fixtures.ts` - `startFarm`, the plain-language assertion and the
  shared checks.
- `scripts/` - generator, structural checker, a prompt viewer and the
  results-folder index.
- `specs/` - one `.e2e.ts` per prompt.

See [CONVENTIONS.md](CONVENTIONS.md) for the spec shape and stub rules.
