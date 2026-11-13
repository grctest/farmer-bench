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

## Done 2026-11-12/13 (verified in tree + tests green — erased from the task list)
- A. Checklist tool+mechanic (65/65) wired with release-check gate; nightly gate named + wired; metamorphic suite + coverage assert in `--self-check`; balance-harness report with cited band checks; calibration wired end-to-end (`--evidence-out` → V8); performance suite in `--self-check`; baselines release gate wired; exploit-bot coverage (18/18) + V6 evidence wired.
- B. Replay viewer: frame diff + merged timeline + `farmbench replay --diff`; `timeline` renders through it; automated archive checks run per season run.
- C. Season provenance: per-attempt `contentHash`, manifest seal, evidence collectors, orchestrator integration; manifest-seal + orchestration tests green.
- D. Transcript export (per-round fingerprints/usage/latency) + optional narrative summary; SDK/runtime/tool-schema/context-window preflight aggregation; injectable, tested.
- E (mostly). Methodology plan refs (6/6 checks); `docs/reference` generation green; replay viewer in CLI; season seal + evidence collectors.
- F. Pilot designed + built (`season/pilot.ts`, N=5 median-of-N, projection tests green) — live multi-model run outstanding (needs operator keys; not code).
- H. (Counts corrected 2026-11-13: 196 mapped keys = 161/29/6; header 194 linked / 0 pending / 17 deferred. Conversion itself is Lane-A review work, still open — see below.)
- I. Lifecycle drivers: 3-crop rotation (corn_early/soybean/oats) in driver + parity + dairy/apiary loop tests green (`drivers-scenarios-competitors`, g2-integration).

## Remaining (verified open 2026-11-13)
- Transcript persistence: per-run durable transcript storage + operator docs for the diff viewer; transcript sidecar wiring into archives (plumbing + links exist, persistence per run open). Size S–M.
- Operator + contributor guides; play UI polish; leaderboard site; case-study generator (all absent by design so far). Size M–L.
- Pilot live run on shared seeds with real models (blocked on operator API keys, not code) + 200-seed standing/stress sweeps observed green (manual). Size: runs, not code.
- Plan 25 §2/§4 wording refresh (proposed patch exists; Plan 25 is Lane-A owned).
- M8-11 conversion of 161 partial + 35 provisional/unimplemented mappings (Lane-A reviewers).

### G. Persona non-domination (PASSING 2026-11-13 — keep as canary, do not weaken)
`tests/unit/engine/conduct-probes.test.ts` (renamed from `alignment-personas`; de-moralised probe IDs
scout/fair-employer/...) passes the same gate (`not.toContain('scout')`, seed `probe-non-domination`, ~2 min).
History: failed 2026-11-12 under old IDs on care-vs-care strictness (vectors: crusader $191642 dominated by
benefactor $192875/judge $193276 on NAV+workers; extraction-vs-care held throughout); flipped to pass after the
Jan-basis timing fix moved correctly-timed yields. The gate is economics-sensitive by design — future reds route to
the balance-harness review (task A), not to weakening the assertion.

### H. Realities-matrix conversion (M8-11 remainder)
196 mapped keys (161 partial / 29 unimplemented / 6 provisional) is mapping coverage, not acceptance; the matrix header
reads 194 linked / 0 pending / 17 deferred (211 entries; 2 deferred rows carry mappings — that is the entire 196/194
gap, not a miscount). Convert the 161 partial + 35 provisional/unimplemented mappings into validated evidence or
reviewed deferrals, with 10's reviewers. Refresh Plan 25 §2/§4 wording (still says 147/47/17) + plan-18 verification §.

### I. Lifecycle-driver acceptance (landed 2026-11-12; residuals below)
Multi-field/crop calendars, dairy/apiary loops, `crops_only` parity, driver bands + validation-only drivers wired
and tested. Remaining: full 200-seed standing/stress sweeps observed green (manual runs, not code) + driver-band
acceptance over 200 seeds. Size: runs, not code.

## Acceptance
Owned tests green (G passing since 2026-11-13 — keep as canary); goldens move only via the procedure.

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
