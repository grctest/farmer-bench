# 08 — Repeatability

## Scope

Repeat a flower cutting cycle and an oilseed harvest cycle in the same year, cross a year boundary, and verify invariants and terminal settlement without assuming profitability.

## Context

Seed `--seed 1` (not run); ruleset `standard`; opening `F-001` zones; horizon 365 days (1,460 ticks). Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Check | Tool / action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night | Persisted state & invariants | Observation / alerts | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Repeat-cut counter | `harvest_field` (one per cut window) | `flowerHarvestReady` gate; max 4/3 cuts | `applyFlowerHarvestCompletion` / `harvestZone` | non-final cut resets stand (`stage: planted`, GDD 0, quality 1) and increments `cutsThisYear`; no new stand | scheduler | `flowerCutting` persists expected cuts, windows, cutsThisYear, cycle start | `get_field_status` exposes `cutsThisYear`/`expectedCutsPerYear` | cut labour ledger per cut | `src/farmbench/engine/flower-contract.ts#createFlowerCuttingState`, `#flowerHarvestReady`; `src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear` | source-verified |
| Multi-cut lots | `harvest_field` zoned | `harvestZone` | distinct `-cutN` lot ids; one lot per cut | zoned lot unique per cut | scheduler | `cutNumber` persisted; invariants uniqueness | inventory shows each cut | each cut has own cut-labour posting (`scope: field:zone`) | `src/farmbench/engine/crop-zones.ts#harvestZone` (line ~1460 `cutSuffix`) | source-verified |
| Final cut clears stand and writes history | `harvest_field` | readiness requires cuts remaining | `applyFlowerHarvestCompletion` / zone commit | clears stand, `withFieldHistoryOncePerCropYear` writes cumulative yield; zoned writes final zone history | scheduler | `fieldHistory` year-key dedupe; bounded 4 seasons | `get_field_status` history; harvest summary | none on clearing | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`; `src/farmbench/engine/field-history.ts#withFieldHistoryOncePerCropYear` | source-verified |
| Harvest summary | `manage_harvest` `status` | `harvestLogisticsToolEntries` | `upsertHarvestSummary` | stores `{fieldId, cropId, yearIndex, quantity, unit, …}`; 4-year retention | completion | `assertHarvestSummaryState` | readout `harvestSummaries` | revenue/cost/net reconciled | `src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary`; `src/farmbench/engine/crop-completion.ts` | source-verified |
| Year-boundary replay guard | `end_day` / `advance_one_day` (dispatcher) | clock registry | `flowerCutCycleForYear` | resets cut count across year with `cycleStartYearIndex`; pinned by `assertFlowerCutRolloverReplay` | Night rollover | persisted cycle state | rollover day 365→1 | none | `src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear`, `#assertFlowerCutRolloverReplay` | source-verified |
| Oilseed second harvest cycle | `harvest_field` next year | same harvest path | `applyHarvestCompletion` | new stand, lot unit lb | scheduler | `fieldHistory` year rows | `get_field_status` | grading/drying | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` | source-verified |
| Invariants after tick | every validated tick | `assertStateInvariants` | invariants hub | validates ledger, ids, history, harvest summary, flower quality | tick boundary | all state | failures surface as TypeError | passes | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` | source-verified |
| Terminal settlement | `scoreFarmRun` / `terminalNavCents` | `scoring#scoreFarmRun` | dual-basis NAV | read-only | year end | opening and terminal snapshots | result summary | holding + forced basis | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |

## Findings

- Repeating cuts is supported by the persisted counter and the `flowerCutCycleForYear` rollover; there is no harness fault visible in source.
- The second-cycle lot namespace issue (MXF-03), the zoned yield parity difference (MXF-08) and the missing flower NAV line (MXF-01) affect repeatability accounting but not the cut cycle itself.
- Profitability is **not** asserted: no fixed-seed run was executed.

## Status

- **Fully functional** at source level for repeatability mechanics; economic outcome unverified.
- Evidence class: `source-verified` only. Runtime probe: not performed.
- **Remediation (2026-12-31):** implemented and verified — the referenced repeatability accounting gaps (MXF-01, MXF-03, MXF-08, MXF-09) are closed; the pre-remediation findings above are retained as audit evidence. See `findings-and-fixes.md` Implementation status.

