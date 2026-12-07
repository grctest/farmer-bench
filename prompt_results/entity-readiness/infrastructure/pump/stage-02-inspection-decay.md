# Stage 2 — Inspection and condition decay

Inspection must roll a seeded condition/overdue failure without itself applying the condition penalty; Night must apply the `-15` condition loss; a passed inspection must update the inspection stamps; the annual clock must advance correctly across a year boundary.

## Verdict

**Partially functional.** The inspection formula and seeded stream match the spec and a passed inspection updates the stamps, but (a) the `-15` penalty is only applied to Night-initiated failures because Night skips already-failed assets, (b) the annual overdue arithmetic over-counts by a full year, and (c) ordinary condition decay for infrastructure assets does not exist.

## Evidence matrix

| Claim | Location | Class |
|---|---|---|
| Inspection risk `min(0.95, ((100−condition)/100)*0.3 + overdue*0.002)` | `src/farmbench/engine/infrastructure-assets.ts:889-893` | source-verified |
| Seeded draw uses `machinery` stream key `infrastructure:<id>` | `src/farmbench/engine/infrastructure-assets.ts:894-901` | source-verified |
| On failure sets `failed/failedYearIndex/failedDay`, does **not** change `conditionPct` | `src/farmbench/engine/infrastructure-assets.ts:902-913` | source-verified |
| Passed inspection sets `lastInspectedYearIndex`/`lastInspectedDay` and clears the due-notice stamp | `src/farmbench/engine/infrastructure-assets.ts:902-905,282-289` | source-verified |
| Night failure risk `min(0.9, ((100−condition)/100)*0.2 + overdue*0.002)` and `conditionPct − 15` | `src/farmbench/engine/infrastructure-assets.ts:3106-3132` (risk 3112-3115, loss 3129) | source-verified |
| Night loop skips assets already `failed === true`, so an inspection-detected failure never receives the `-15` loss | `src/farmbench/engine/infrastructure-assets.ts:3108` | source-verified |
| No ordinary wear is applied to infrastructure assets; `structuresWearNight` only touches `state.structures` and manure facilities | `src/farmbench/engine/finance/structure-wear-night.ts:15-53` | source-verified |
| `infrastructureOverdueDays = max(0, (yearIndex−origin)*365 + day − dueDay)` | `src/farmbench/engine/infrastructure-service.ts:103-115` | source-verified |

## Trace

- **Public tool/schema:** `inspect_infrastructure_asset` (`assetId`/`asset_id`), phase `M/A/E`; requires the run seed in the context.
- **Registration/availability:** entry at order 59.92; no hidden prerequisites.
- **Handler:** calls `inspectInfrastructureAsset(state, assetId, context.seed)`; returns `INSPECTION_DEFECT` on a failed draw.
- **Engine mutation:** stamps inspection date and possibly `failed`.
- **Scheduler/Night caller:** `advanceInfrastructureNight` called from `runNightAutomations` (`src/farmbench/engine/automation.ts:501`).
- **Persisted state/invariants:** failure date completeness is validated (`assertInfrastructureState`).
- **Observation/alert:** `get_infrastructure_status` exposes overdue days and enabling tool.
- **Ledger/NAV settlement:** none at inspection; NAV follows condition via `infrastructureAssetNavValueCents`.
- **Exact symbols:** `inspectInfrastructureAsset`, `advanceInfrastructureNight`, `infrastructureOverdueDays`.
- **Evidence class:** source-verified.

## Defect detail (overdue arithmetic)

With `dueDay = 110`, inspecting on year 0 day 110 sets `lastInspectedYearIndex = 0`. On year 1 day 110 the formula returns `(1−0)*365 + 110 − 110 = 365` overdue days, not 0. The Night risk then becomes `min(0.9, 0 + 365*0.002) = 0.73` for a pump at full condition that was inspected exactly on schedule. The same inflation occurs after every inspection, so an annually-maintained pump is treated as chronically overdue. This is a source-arithmetic defect, not a runtime observation. See finding P-03.
