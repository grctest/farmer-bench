# Coverage-run-cap-fallback farmer — readiness audit index

Scope: one narrow systems lens — **is the logged permille fallback actually triggered by the RLE run cap and cell cap (not by raster resolution), and do coverage invariants hold?** The audit adopts a `--seed 1` agent persona that creates large coverage work orders, varies `cellM` across 1/5/10, pushes rasterization past both caps, reads any fallback note, and checks coverage state after each commit. It traces every stage from orientation through a 365-day season. It does **not** audit broad farm profitability, nutrient/market/livestock tech trees, home life or succession (scope guardrails, prompt §5).

No live model provider was invoked. No `src/`, `tests/`, `lat.md/` or code file was modified. No probe hit a transient parse error, so no tree mirror was needed (the unique data dir was `FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-12`).

## Probe setup

Every probe below was run after `export PATH="/workspace/.tools:$PATH"` (default `bun` is broken) and `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-12`. Probe scripts live in `/tmp/opencode/probe-12-scripts/` and import the live source via absolute paths. Nothing was hand-authored: observed fields are copied from the `.out` capture files.

| Probe | Command | Observed result |
|---|---|---|
| Environment / repair check | `bun run farmbench smoke --seed 1` | `m0_noop_clock_smoke`, `phasesAdvanced: 4`, `finalClock {yearIndex:0,day:2,phase:"morning",ticks:4}`, `stateHash e4f7b0d0…` |
| Mask-cap sweep | `bun /tmp/opencode/probe-12-scripts/probe-mask.ts` | caps `CELL_CAP 100000`, `RUN_CAP 512`, note constant fixed; max encoded runs across every non-null grid = **1**; `runCapReachable: false`; cell-cap note emitted only with an explicit `onNote` sink; production-signatured call collected **0** notes |
| Run-cap reachability | `bun /tmp/opencode/probe-12-scripts/probe-runcap.ts` | tool-realistic 6-zone orders produce at most **6** runs; even 256/300/400 engine-level zones cap at 256/269/242 runs (bounded by `cols≤285`); `runCapReasonSeen: false`, `cellCapReasonSeen: true` |
| Dispatcher persona (seed 1) | `bun /tmp/opencode/probe-12-scripts/probe-dispatcher.ts` | `start_work_order` with `zoneId:'Z-1',zoneAcres:40,cellM:1` returned OK on the **default** run; activation OK; after 4 phases `progressPct 86.4`, `doneRuns [{r0:0,r1:1,c0:0,c1:86}]` (percent band); `observationMentionsNote:false`, `observationMentionsMask:false` |
| Fixed-seed no-op year | `bun run farmbench run --seed 1` | `steps 1460`, `finalHash 8a648f99…`, `navCents 19359296` |
| Fixed-seed scripted year | `bun run farmbench run --driver scripted_farm_year --seed 1` | exit 0, `ticks 1460`, `finalHash b5ec822f…`, `navCents 21374167`, `profitCents 240167`, `profitable true`, `harvestedCropLots 1` |

Probe captures: `probe-mask.out`, `probe-runcap.out`, `probe-dispatcher.out`, `probe-year-noop.out`, `probe-year-scripted.out` in `/tmp/opencode/probe-12-scripts/`.

## Stage documents

1. [Orientation](01-orientation.md) — what the agent can see about coverage encoding, cell addressing and the caps before creating orders.
2. [Order creation](02-order-creation.md) — whether a coverage work order initializes a bounded cell grid.
3. [Rasterization](03-rasterization.md) — whether field operations become encoded coverage runs on a real grid.
4. [Run-cap boundary](04-run-cap-boundary.md) — `WORK_ORDER_MASK_RUN_CAP` and whether exceeding it logs a fallback.
5. [Cell-cap boundary](05-cell-cap-boundary.md) — `WORK_ORDER_MASK_CELL_CAP`, the silent-null seam and the note that is actually emitted.
6. [Fallback text](06-fallback-text.md) — `WORK_ORDER_MASK_FALLBACK_NOTE`, permille vs percent, and cap-cause visibility.
7. [Invariant check](07-invariant-check.md) — `assertCoverageInvariants`, commit-time checks and the discarded semantic cross-check.
8. [Evidence and settlement](08-evidence-and-settlement.md) — the fixed-seed 365-day year and whether fallback/invariants reach sealed state.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — neither live `advanceWorkOrder` caller passes `onNote`; the documented "logged fallback" is test-only and never reaches the agent (F1).
2. **Critical** — `WORK_ORDER_MASK_RUN_CAP` (512) is unreachable: the square synthetic grid hits the 100k cell cap at ~316 columns, so encoded runs never exceed ~316 (and only 6 with the tool-surface zone limit) (F2).
3. **High** — the only semantic coverage cross-check (`workedFraction` implied acres) is computed then discarded (`void impliedAcres`), so "invariants hold" is structural-only (F3).

## Documentation grounding

Design intent read for section 1: all non-test `lat.md/*.md` files plus root `README.md` (plans/, deferred/, `lat.md/tests/**`, `lat.md/.cache/**` excluded). Primary anchors: `lat.md/scheduler.md#Coverage encoding and zone commits`, `lat.md/scheduler.md#Coverage and zones`, `lat.md/spatial-internals.md#Cell addressing and hashing`, `lat.md/spatial-internals.md#Coverage masks`, `lat.md/spatial-realism.md#Grid truth`, `lat.md/simulation.md#Phase clock`, `lat.md/tools#Observations`, `lat.md/tool-catalog.md#Observation and memory`, `lat.md/agent-readiness.md`.
