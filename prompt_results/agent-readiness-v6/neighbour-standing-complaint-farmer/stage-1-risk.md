# Stage 1 — Risk

`driftComplaintRisk` derives complaint likelihood from wind, buffer/neighbour geometry and persisted neighbour state, with a live spray-complaint caller and a read-only agent tool. Evidence: **source-verified** unless marked otherwise.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_drift_risk` in `communityToolEntries` (registry/community.ts:1629-1664) |
| Reachable | Pass | neighbours seeded with distance/bearing/sensitiveCrop; `neighbourIsDriftExposed` at community.ts:550 |
| Executed | Pass | `crop-interventions.ts:294-327` computes risk and records a state-bound spray complaint |
| Effective | Pass | risk feeds complaint probability; standing bands/multipliers live at community.ts:119-140 |
| Observable | Pass | `communityAlerts` (community.ts:1182) and `get_drift_risk` data |
| Settled/durable | Pass | notice + neighbour state persisted; invariants-community.ts:44-45 |
| Repeatable | Pass | bounded probability, replay-stable notice id `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` |

## Complete trace

- **Public tool / schema:** `get_drift_risk` (order 91, domain `community`, phase `*`); args `cropId`/`crop`, advisory `windMs`, `windDirectionDeg`; returns `driftComplaintRisk`, `neighbours`, `enablingTool: 'spray_field'`.
- **Registration / predicate:** `communityToolEntries` at `tools/registry/community.ts:285` → `TOOL_REGISTRY` via `tools/registry.ts:194`; `providerVisibleTools()` / `exportToolSchemas()` expose it; `availableToolsForState` admits it at phase `*`; `validateToolArgs` + `normalizeToolArgKeys` then `invokeTool` (dispatcher.ts:901).
- **Handler:** `tools/registry/community.ts:1635-1663` defaults wind from `dailyWeather(seed, day)`; caller wind is explicitly advisory (description line 1634).
- **Engine mutation:** none in the tool. Real mutation is in `engine/crop-interventions.ts:310-327`: `driftComplaintRisk({neighbours:[neighbour]}, state weather, sprayedCropId)` scales a seeded roll; on success `recordNeighbourComplaint` writes standing debit and a `SPRAY_DRIFT_COMPLAINT` notice.
- **Scheduler / Night:** `applyCommunityComplaintEvents` (community.ts:1081-1179) called from `engine/finance/lifecycle-night.ts:24`; `resetFoodBankIntake` at :29.
- **Persisted state / invariants:** `state.neighbours[].standing/complaints`, `state.notices`; `engine/state/invariants-community.ts` asserts standing in 0..100 and complaint counts non-negative.
- **Observation / alert:** `communityAlerts` names `respond_to_complaint`; `communityReport` publishes band, complaints, distance, bearing.
- **Ledger / NAV:** risk itself posts no cash; standing enters `environmentalQualityBreakdown` (scoring.ts), donated portion neutralized.
- **Source symbols:** `community.ts#driftComplaintRisk:571`, `#neighbourIsDriftExposed:550`, `crop-interventions.ts:310`, `registry/community.ts#get_drift_risk`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `neighbourSaleBlock`, `driftComplaintRisk`, `recordNeighbourComplaint`, `resolveDonationLot`, `deliver_to_coop`. Historical stage analysis above is retained.
