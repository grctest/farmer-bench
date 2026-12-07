# Stage 2 — Inspection and condition decay

**Result: Partially functional** (formula correct; overdue clock wrong after a late inspection, F-03).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Public tool | `inspect_infrastructure_asset` (`operations`, action `inspect_infrastructure`, phase `M/A/E`) | `src/farmbench/tools/registry/infrastructure.ts:210` | source-verified |
| Requires seed | Rejects with `VALIDATION_ERROR` when `context.seed` is empty | `src/farmbench/tools/registry/infrastructure.ts:219-225` | source-verified |
| Handler | Calls `inspectInfrastructureAsset(state, assetId, seed)`; returns `INSPECTION_DEFECT` when failed | `src/farmbench/tools/registry/infrastructure.ts:227-236` | source-verified |
| Risk formula | `min(0.95, ((100-condition)/100)*0.3 + overdue*0.002)` | `src/farmbench/engine/infrastructure-assets.ts:890-893` | source-verified |
| RNG stream | `uniform(seed, 'machinery', day, 'infrastructure:<assetId>', 0)` | `src/farmbench/engine/infrastructure-assets.ts:894-901` | source-verified |
| Failed draw effect | Sets `failed`, `failedYearIndex`, `failedDay`; **does not** change condition | `src/farmbench/engine/infrastructure-assets.ts:902-913` | source-verified |
| Passed inspection | Writes `lastInspectedYearIndex`/`lastInspectedDay`, clears due-notice stamp | `src/farmbench/engine/infrastructure-assets.ts:903-905` | source-verified |
| Night condition loss | `max(0, conditionPct - 15)` on a Night failure roll | `src/farmbench/engine/infrastructure-assets.ts:3123-3130` | source-verified |
| Overdue clock | `max(0, (yearIndex-origin)*365 + day - dueDay)`, origin = last inspected **year** (or registered year) | `src/farmbench/engine/infrastructure-service.ts:103-115` | source-verified |

## Trace

Inspection is dispatched by `inspect_infrastructure_asset` → `inspectInfrastructureAsset` (`infrastructure-assets.ts:876`). The seeded draw uses the `machinery` stream keyed by `infrastructure:<id>`, exactly as the prompt describes. On failure only the failure stamps are written; the 15-point condition penalty is applied by `advanceInfrastructureNight` (`:3093`) when its own seeded Night roll fails (`:3123-3130`). A passed inspection updates the inspection year/day.

**Gap (F-03):** `infrastructureOverdueDays` (`infrastructure-service.ts:103`) reads `lastInspectedYearIndex` but never `lastInspectedDay`. Consequences:

- Inspecting late (e.g. day 200 with dueDay 140) leaves `overdueDays = 60` for the rest of the year, so `get_infrastructure_status` and the next inspection's risk still show overdue immediately after a successful inspection.
- At the year boundary the year-difference term adds a full 365, so a late inspection over-counts by the inspection day-of-year in the next year.

The Night failure pass is partly shielded because it skips assets whose `lastInspectedYearIndex === clock.yearIndex` (`infrastructure-assets.ts:3109`), but the status read and inspection risk are not. There is no time-based condition decay: condition falls only through a Night failure, storm, or flood.
