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
bun run e2e         # run the whole suite in one invocation

# one parsed prompt, while writing specs by hand
bun run parse-prompt scenario-prompts/01-chicken-farmer.md
```

`scripts/check-specs.ts` proves the mirror without a browser: every prompt has
its spec at the same relative path, no spec exists without a prompt, every spec
imports its prompt and calls `sharedChecks()`, and every stub matches an
acceptance criterion exactly.

## Running the suite safely

The suite is Chromium-heavy and this workspace runs inside Docker, so it is
always run **one worker, one spec at a time**. Never run it in parallel (the
old five-agent setup is archived; five Chromium trees plus five servers is what
crashed Docker Desktop).

```bash
# a single spec
node node_modules/@playwright/test/cli.js test specs/scenario-prompts/01-chicken-farmer.e2e.ts

# the full campaign: every spec, chunked, resumable, crash-bounded
PATH=/workspace/.bun/bin:$PATH bun scripts/run-campaign.ts \
  --out .campaign --chunk-size 5

# fold finished chunks into the UX reports (one pass, or keep watching)
PATH=/workspace/.bun/bin:$PATH bun scripts/enhance-reports.ts --campaign .campaign
PATH=/workspace/.bun/bin:$PATH bun scripts/enhance-reports.ts --campaign .campaign --watch
```

`run-campaign.ts` runs each chunk (five specs) in its own server and browser,
tears both down, writes a Playwright JSON report, and records the outcome in
`.campaign/ledger.json`. Re-running it resumes the pending specs; a crashed
chunk is retried once (two attempts) and then parked. `enhance-reports.ts` maps each finished
spec to its report in `../gameplay_ux_reports/` and writes the marked
`## Test run evidence` section (run line, per-test outcomes, new truths).

When a fix lands, requeue the specs it should unblock (stop the campaign
first): `bun scripts/run-campaign.ts --out .campaign --requeue-failed` retries
every spec with unexpected failures, and `--requeue <path fragment>` retries a
named slice. The next run picks them up as pending specs.

Environment knobs on the config: `UX_E2E_PORT` (default 4316 - the
`src/_astro` dashboard suite owns 4310, so they never collide),
`UX_E2E_DATA_DIR`, `UX_E2E_OUTPUT_DIR`, `UX_E2E_EXTERNAL_SERVER=1`,
`UX_E2E_GLOBAL_TIMEOUT_MS`, `UX_E2E_RETRIES`.

## Layout

- `playwright.config.ts` - web server (Elysia on 127.0.0.1:4316), single worker,
  hardened Chromium flags (notably `--disable-dev-shm-usage`).
- `support/prompts.ts` - parses prompt markdown into title, Guided Farm
  surfaces and acceptance criteria.
- `support/reports.ts` - parses UX reports (verdict, evidence refs, gaps).
- `support/results.ts` - resolves each prompt to its `prompt_results/` folder
  by token overlap, since that tree predates the prompt library's naming.
- `support/fixtures.ts` - `startFarm`, the plain-language assertion and the
  shared checks.
- `scripts/` - generator, structural checker, a prompt viewer, the
  results-folder index, the campaign runner (`run-campaign.ts`) and the report
  enhancer (`enhance-reports.ts`).
- `specs/` - one `.e2e.ts` per prompt.

See [CONVENTIONS.md](CONVENTIONS.md) for the spec shape and stub rules.
