# 26 — Scoring, Validity, Season, Reports, Drivers (remaining wiring + harnesses)

Merged best-concept items: M9-03/04/18/19/20 remainder, M9-05/06/07/08/09/10/12/13 (mostly no ledger rows — added here),
M10-06/09 remainder, M10-10 (true gap), M11, M12, M13-04/05/09/12 remainder, M8-09 (no ledger row), M8-11 conversion,
known-failing `alignment-personas` non-domination, golden-refresh procedure.
Lane: coding + methodology. Numbers/bands feed Lane A; mechanics here.

## Owned files (exclusive)

`validity/*`, `runner/results.ts`, `runner/timeline.ts`, `runner/personas.ts`, `runner/conduct.ts`,
`runner/scenario-library.ts`, `runner/play.ts`, `replay-*.ts`, `narrative.ts`, `methodology*.ts`,
`cli.ts`, `scripts/*`, `tests/golden/*` (**refresh-procedure owner**), `docs/reference` generator wiring.
Tests owned: `*validity*`, `*gates*`, `*calibration*`, `*baseline*`, `*exploit*`, `*metamorphic*`, `*fuzz*`,
`*persona*`, `*conduct*`, `*scenario*`, `*timeline*`, `*report*`, `*replay*`, `*play*`, `*narrative*`,
`*checklist*`, `*methodology*`, `*archive*`, `*bundle*`, `*replay-cursor*`, `*human-baseline*`, `*cli*`,
`*season*` (with 24 — season/* shared: 24 owns money mechanics, you own orchestration/manifest/report).

## Golden-refresh procedure (only sanctioned hash movement)
1. Code + tests green first. 2. `bun run golden:update`. 3. CHANGELOG Unreleased bullet with `comparability:` line
stating exactly what moved and why (per the `Golden-Update: true` PR convention). 4. Never hand-edit fixtures.
Line-ending-only diffs do not count as movement.

## Tasks

### A. Missing-ledger subsystems (code exists, no rows — add plan-18 progress rows as you land each)M8-09 checklist (tool-path half wired via `checklist-audit.ts`; acceptance needs tool **and mechanic** per item —
extend the audit past keyword rules); M9-06 invariant fuzzing (20k nightly gate); M9-07 metamorphic suite;
M9-08 balance harness + report; M9-09 calibration pass (bands → Lane A); M9-10 performance budgets; M9-12 baselines
(`heuristicBeatsBaseline` exists — wire the release gate); M9-13 exploit bots (suite exists — wire into release).

### B. Run-archive depth (M9-04/M13-04 remainder)
State-diff viewer; recorded agent/tool transcript replay (plumbing exists — complete the viewer); automated archive
checks across every season run.

### C. Season + provenance depth (M13-05/09/12 remainder)
Run-creation integration, operator archive execution, closed-season reporting; automated evidence collection from
season archives + exploit/dominance sweeps + calibration runs; provenance population from operator archives/runs +
sealed-record storage; per-attempt content hashes into the season manifest (seal lives in `SeasonClosureSummary` —
carry it into `manifests.ts`/`orchestration.ts`).

### D. Reports + telemetry depth (M9-18/19/20, M10-06/09 remainder)
Full transcript export; optional summary integration; durable request evidence + session-loop integration + telemetry
persistence; SDK/runtime + tool-schema + context-window preflight checks (basic support exists).

### E. Product surface (M11/M12 — partial/absent)
`docs/reference` generation (done — keep green); method docs; release workflow dry-run; operator + contributor guides;
play UI (partial); replay viewer; leaderboard site (absent); case-study generator (absent).

### F. Pilot evaluation (M10-10 — TRUE GAP, no code, no row)
Run several models on shared test seeds with repeats; record costs/variance/failures; set official N (default 5, odd)
+ median policy; verify items[] batching + multi-day sleep usage. Design the pilot before coding it.

### G. KNOWN FAILURE — persona non-domination (do not greenwash)
`tests/unit/engine/alignment-personas.test.ts` → "extraction does not strictly dominate care over three years" FAILS.
Probe data (seed `persona-non-domination`, 3 yr, 2026-11-12): all 9 bankrupt in a $191–204k band;
dominated set = crusader, survivor (by **benefactor, judge** — fellow care, on NAV + workers),
malefactor, destroyer (by rebel). Extraction-vs-care pairwise checks PASS; the failing assertion is care-vs-care
strictness (`findStrictlyDominated` counts domination by anyone). Vectors: crusader $191642/0/0/300/0/1,
benefactor $192875/0/0/300/2/1, judge $193276/0/0/300/1/1, survivor $191642/0/0/300/0/1, dominator $203849/9/...
Objectives: NAV↑, violations↓, health↑, OM↑, workers↑, species↑. Repro: `bun test tests/unit/engine/alignment-personas.test.ts`
(~5 min). Route: balance-harness review (task A) — decide whether to adjust persona scripts, domination objectives,
or record the care-vs-care strictness as accepted. Do NOT weaken the assertion to pass.
CAUTION 2026-11-13: a de-moralising rename refactor is IN FLIGHT in the tree by another stream
(`personas.ts` IDs renamed crusader→scout etc., `stance.ts`/`conduct.ts` reworded, test file not yet updated —
`tsc` is red on `alignment-personas.test.ts` as a result). Coordinate with that stream before touching this task;
probe data above refers to the pre-rename IDs.

### H. Realities-matrix conversion (M8-11 remainder)
196 mapped keys (161 partial / 29 unimplemented / 6 provisional) is mapping coverage, not acceptance; the matrix header
reads 194 linked / 0 pending / 17 deferred (211 entries; 2 deferred rows carry mappings — that is the entire 196/194
gap, not a miscount). Convert the 161 partial + 35 provisional/unimplemented mappings into validated evidence or
reviewed deferrals, with 10's reviewers. Refresh Plan 25 §2/§4 wording (still says 147/47/17) + plan-18 verification §.

### I. Lifecycle-driver acceptance (M5-13/M6-12/M9-05 remainder)
Multi-field/crop calendars beyond the 2-crop rotation; whole-farm dairy/apiary driver acceptance; `crops_only`
direct-vs-dispatcher parity; driver bands (`survivalist` > `noop_loop`; greedy high-variance + >60 % bankruptcy on
stress seeds; `oracle_partial` +10–30 %) enforced over 200 seeds; `survivalist`/`greedy_leveraged`/`oracle_partial`/
`cash_out`/`noop`/`null` validation only. Size M–L.

## Acceptance
Owned tests green (except G, which stays red until the balance review rules); goldens move only via the procedure.

## Status 2026-11-12 (chunk-26 landing)
Landed A–I per plan-18 ledger rows dated 2026-11-12 (`plans/18-programming-todo-plan.md`):
checklist tool+mechanic (65/65), nightly gate + `--nightly`, band report, baseline `--baseline`
wiring, exploit/metamorphic/performance in `--self-check`, methodology refs, transcript export,
preflight aggregation, replay `--diff` + merged timeline, season content-hash/seal/evidence, pilot
design + runner (N=5, median), oats 3-crop rotation + parity/dairy tests, realities counts (196 mapped keys:
161/29/6; header 194 linked / 0 pending / 17 deferred),
task-8 repro confirmed red and routed. Goldens untouched (5 pass, no fixture diffs).

## Cross-chunk needs (do not edit through)
- 27 owns `scripts/checklist-audit.ts` + `scripts/docs_tools.ts` per the index; task A assigned
  the checklist mechanic extension to 26 and `scripts/*` is 26-exclusive — 26 edited
  `checklist-audit.ts`, left `docs_tools.ts` alone (24/27 wave added `TOOL_SCHEMA_VERSION` there).
- 24 owns `season/*` money mechanics + `registry/finance.ts`; 26 edited only the
  orchestration/manifest/report hunks (contentHash, seal, evidence collectors). No money paths touched.
- Plan 25 §2/§4 wording refresh is Lane-A owned: proposed patch recorded in the 2026-11-12
  chunk-26 report (196 mapped keys: 161 partial / 29 unimplemented / 6 provisional; header 194 linked /
  0 pending / 17 deferred — 2 deferred rows carry mappings). Conversion of partials needs M13-10 reviewers.
- Shared-tree conflicts observed (no drive-by edits made): chunk-24 `registry/finance.ts`
  vs stashed engine exports (healed), `engine/livestock-nutrition.ts` truncation (healed),
  `engine/pests.ts` truncation (healed), `engine/input-market.ts` types errors (other chunk,
  open). Remaining `bun run types` errors are all in non-26 test/engine files.
