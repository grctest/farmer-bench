# Prompt: The weed-program farmer

Static audit of FarmBench's agentic readiness under one narrow strategy: a
weed-program manager whose edge is clean fields without treadmill chemistry.
Re-derived from current source on 2026-12-29 for
`prompts/scenario-prompts/41-weed-program-farmer.md`. Remediated and re-verified
on 2026-12-31 (see "Implementation status" in
[findings-and-fixes.md](findings-and-fixes.md)).

## Verdict (post-remediation, 2026-12-31)

**Fully functional (technical)** — every weed-program stage resolves in current
source, all five findings (1 Medium + 4 Low) are implemented, and the remediated
seams are exercised by executed regression tests. Economic viability is reported
separately and is not claimed from a fixed-seed 365-day persona run.

| Result | Outcome |
|---|---|
| Overall verdict | **Fully functional (technical)** |
| Technical support | All 7 stages wired end to end; all findings implemented and verified by executed tests (`tests/unit/agent-readiness-v6-weed-program-farmer.test.ts`, 13 passing) |
| Economic result | Per-pass mechanical cost ordering (weeder 800, hoe 1,400 c/ac) is cheaper than chemistry (2,800 c/ac ladder + 1,850–2,200 c/L product) by source-verified arithmetic; a fixed-seed 365-day persona profitability run is not claimed |

### Current-state findings

| ID | Severity | Status (2026-12-31) | Summary |
|---|---|---|---|
| F-41-1 | Medium | Implemented and verified | `get_field_status`, the observation field view and `scout_field` now publish the persisted mechanical-resistance stamp (`mechanicalResistance`) plus the cross-field carrier slice |
| F-41-2 | Low | Implemented and verified | The advisory seedbank projection publishes `projectionBasis` (assumed escapes/controls, season days, per-event rates) and the alert uses the same cadence as the status read |
| F-41-3 | Low | Implemented and verified | The catalog bundle now carries `weedLadder` (`catalog/weed-ladder.ts`), so `scout_field` reports `weedLadderSource: 'catalog'` |
| F-41-4 | Low | Implemented and verified | `STAGE_WINDOW` was already in the strict blocking set and violation map in current source; confirmed by executed tests |
| F-41-5 | Low | Implemented and verified | `start_work_order` documents the `operation=weed` implement prerequisite (mechanical_weeder/row_hoe, `buy_machine`/`lease_machine`, `get_machinery_status`) |

### Current-state stage table

| Stage | Pre-remediation state | Current state (2026-12-31) |
|---|---|---|
| 1 Orientation | wired; F-41-1/F-41-2 gaps | wired; mechanical resistance + projection basis published |
| 2 Seedbank and carryover | wired; F-41-2 projection gap | wired; projection basis honest and consistent across reads |
| 3 Mode rotation | wired | wired (unchanged) |
| 4 Mechanical control | wired; F-41-1/F-41-5 gaps | wired; mechanical resistance observable; implement prerequisite documented |
| 5 Tillage and rotation | wired | wired (unchanged) |
| 6 Label gates | wired; F-41-4 gap | wired; `STAGE_WINDOW` strictly blocked and violation-mapped |
| 7 Profit | static ordering only | static ordering only (no persona profitability claim) |

## Pre-remediation audit snapshot (2026-12-29)

The material below is the original audit evidence, preserved verbatim.

### Verdict (2026-12-29)

**Not verifiable** — source-only audit. The weed-program loop resolves in
current source at every stage, but no fixed-seed 365-day public-dispatcher run
was authorised or executed, so the executed/effective/settled/repeatable gates
are not claimed at runtime.

| Result | Outcome |
|---|---|
| Overall verdict | **Not verifiable** (superseded by the post-remediation verdict above) |
| Technical support (static) | Strong static support; all 7 stages wired end to end; no Critical or High defects found; 1 Medium + 4 Low findings |
| Economic result | Not re-probed. Static per-pass ordering is mechanical (800/1,400 c/ac) cheaper than chemistry (2,800 c/ac ladder + 1,850–2,200 c/L product), but persona profitability over a fixed-seed 365-day season is unproven |

### Findings summary (as audited 2026-12-29)

| ID | Severity | Summary |
|---|---|---|
| F-41-1 | Medium | Persisted mechanical-resistance stamp (`field.weedResistance`) changes weed-pass efficacy but is not published by `get_field_status` / observation (`weedRisk`), only surfaced after the fact by a notice |
| F-41-2 | Low | Advisory `projectWeedSeedbank` uses fixed per-season event assumptions that disagree with live tick math; status call sites pass `controlsPerSeason: 0` |
| F-41-3 | Low | `WEED_LADDER_CATALOG_ROW` has no catalog-bundle consumer; `catalog.weedLadder` is never populated so `weedLadderSource` always reports `constants` |
| F-41-4 | Low | `STAGE_WINDOW` label reason is neither blocking nor violation-mapped, so a stage-window breach is silently allowed in both standard and strict modes |
| F-41-5 | Low | Opening fleet carries no weeder or row hoe; mechanical control requires a purchase/lease before the first pass |

### Audit conditions (2026-12-29)

| Field | Value |
|---|---|
| Seed | not applicable — no run executed |
| Ruleset | `realism_v1` (default `run-config`) |
| Opening scenario | `buildStartingState` standard opening (`OPENING_SEED = 'farmbench'`) |
| Horizon | 365 days / 4 phases per day |
| Runtime probe | not authorised, not run (audit pass only) |
| Systemic test suite | not run in the audit pass (forbidden by the audit prompt: no `bun test`, no full check chain, no live provider) |

### Evidence classes (2026-12-29)

- `source-verified` — read from the current `src/` tree.
- `committed-artifact` — a checked-in artifact, treated as dated evidence only.
- `runtime-probed` — produced by an executed run. None in the audit pass; the
  2026-12-31 remediation adds executed narrow regression tests.
- `historical` — from prior audit text, used only as a finding-ID lead.

## Verified resolved (from prior audit)

- L-41-3 (seedbank projection wired to a status read) — verified in source:
  `weedRiskView` in `src/farmbench/tools/registry/observability.ts` and the
  `weedRisk` block in `src/farmbench/engine/observe-views.ts` both call
  `projectWeedSeedbank`.
- M-41-1 (weed-pass charges dedupe on structured order tags) — verified in
  source: `weedChargeOrderTag` / `ledgerRecordsWeedOrder` / `withWeedOrderTags`
  in `src/farmbench/engine/agronomy.ts`, consumed by `weedCompletionCharges`.

## Report contents

- [verification.md](verification.md) — anchor, symbol, and reference verification
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-seedbank-and-carryover.md](stage-2-seedbank-and-carryover.md)
- [stage-3-mode-rotation.md](stage-3-mode-rotation.md)
- [stage-4-mechanical-control.md](stage-4-mechanical-control.md)
- [stage-5-tillage-and-rotation.md](stage-5-tillage-and-rotation.md)
- [stage-6-label-gates.md](stage-6-label-gates.md)
- [stage-7-profit.md](stage-7-profit.md)

## Method

Source-first: `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` /
`availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` →
`invokeTool` → handler → engine mutation → scheduler/Night → observation →
ledger/scoring → invariants. The required `lat.md/` documents, `README.md` and
`CHANGELOG.md` were read first; `plans/` and `deferred/` were not read. No
source, test, catalog, config or `lat.md/` file was modified.

