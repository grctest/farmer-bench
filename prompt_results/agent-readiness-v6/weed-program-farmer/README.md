# Prompt: The weed-program farmer

Static audit of FarmBench's agentic readiness under one narrow strategy: a
weed-program manager whose edge is clean fields without treadmill chemistry.
Re-derived from current source on 2026-12-29 for
`prompts/scenario-prompts/41-weed-program-farmer.md`.

## Verdict

**Not verifiable** — source-only audit. The weed-program loop resolves in
current source at every stage, but no fixed-seed 365-day public-dispatcher run
was authorised or executed, so the executed/effective/settled/repeatable gates
are not claimed at runtime.

| Result | Outcome |
|---|---|
| Overall verdict | **Not verifiable** |
| Technical support (static) | Strong static support; all 7 stages wired end to end; no Critical or High defects found; 1 Medium + 4 Low findings |
| Economic result | Not re-probed. Static per-pass ordering is mechanical (800/1,400 c/ac) cheaper than chemistry (2,800 c/ac ladder + 1,850–2,200 c/L product), but persona profitability over a fixed-seed 365-day season is unproven |

## Audit conditions

| Field | Value |
|---|---|
| Seed | not applicable — no run executed |
| Ruleset | `realism_v1` (default `run-config`) |
| Opening scenario | `buildStartingState` standard opening (`OPENING_SEED = 'farmbench'`) |
| Horizon | 365 days / 4 phases per day |
| Runtime probe | not authorised, not run |
| Systemic test suite | not run (forbidden by prompt: no `bun test`, no full check chain, no live provider) |

## Evidence classes

- `source-verified` — read from the current `src/` tree.
- `committed-artifact` — a checked-in artifact, treated as dated evidence only.
- `runtime-probed` — produced by an executed run. None in this pass.
- `historical` — from prior audit text, used only as a finding-ID lead.

## Findings summary

| ID | Severity | Summary |
|---|---|---|
| F-41-1 | Medium | Persisted mechanical-resistance stamp (`field.weedResistance`) changes weed-pass efficacy but is not published by `get_field_status` / observation (`weedRisk`), only surfaced after the fact by a notice |
| F-41-2 | Low | Advisory `projectWeedSeedbank` uses fixed per-season event assumptions that disagree with live tick math; status call sites pass `controlsPerSeason: 0` |
| F-41-3 | Low | `WEED_LADDER_CATALOG_ROW` has no catalog-bundle consumer; `catalog.weedLadder` is never populated so `weedLadderSource` always reports `constants` |
| F-41-4 | Low | `STAGE_WINDOW` label reason is neither blocking nor violation-mapped, so a stage-window breach is silently allowed in both standard and strict modes |
| F-41-5 | Low | Opening fleet carries no weeder or row hoe; mechanical control requires a purchase/lease before the first pass |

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

