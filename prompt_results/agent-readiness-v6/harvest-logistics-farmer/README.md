# Harvest-logistics farmer — agent readiness v6 (source-only re-run)

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC), by direct reads after commits `d65e9624` and `b22a8a34`. Prior v6 deliverables (2026-11-27 20:11) are **historical** leads only; every gap below was re-opened in current source.

**Frame (every artifact):** seed 1 (persona parameter; dispatcher run NOT executed) · rulesetId `standard` (default) · opening scenario: default/base opening state (not probed) · horizon 365 days (1460 ticks). Evidence: **source-verified**, **committed-artifact**; **historical** for prior text. No **runtime-probed** claim.

## Overall verdict: Partially functional

- **Technical support:** Partially functional. Contractor booking/settlement and cost posting are source-supported, and the prior "crew booking creates no executable field work" gap is now fixed for hand-harvest crops (V33-02 fixed). Two material seams remain: caller-authored cart capacity with starvation affecting only an alert (V33-01, High) and straw fate with no residue/nutrient consumer (V33-03, Medium).
- **Economic viability:** Not verifiable from source alone. No fixed-seed 365-day coordination-season probe was run; the committed reference year is unprofitable on seeds 1–3 (root README, committed-artifact) and does not prove this persona.

## Scope

Seven stages of prompt 33 §3: orientation, grain carts, custom crews, standing effects, straw fate, cost settlement, profit. Combine tuning, drying, marketing and selling custom work are excluded except where a coordination decision changes them.

## Severity counts (current)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Grain carts | Partially functional | [stage-2-grain-carts.md](stage-2-grain-carts.md) |
| 3 | Custom crews | Fully functional by source | [stage-3-custom-crews.md](stage-3-custom-crews.md) |
| 4 | Standing effects | Partially functional | [stage-4-standing-effects.md](stage-4-standing-effects.md) |
| 5 | Straw fate | Partially functional | [stage-5-straw-fate.md](stage-5-straw-fate.md) |
| 6 | Cost settlement | Fully functional by source | [stage-6-cost-settlement.md](stage-6-cost-settlement.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **V33-01 (High)** — `manage_harvest action=cart` accepts caller `cartCapacityBu` (default 250, `registry/harvest-logistics.ts:38`) not resolved against an owned machine; `assignGrainCart` computes `starvationRisk` (`harvest-logistics.ts:95-104`) whose only consumers are `harvestLogisticsAlerts:235` and `assertHarvestLogisticsState:985-987`. `capacityResourcesForState` (`scheduler/capacity.ts:193`) does not read cart records, so starvation never reduces throughput/yield.
2. **V33-03 (Medium)** — `setStrawFate` persists `field.strawFate`, but only consumers are the observation view (`observe-views.ts:1701`) and tool status; `residueKgHaForHarvest` (`crop-completion.ts:487`) does not consult fate, and no bale/grazing work-order caller exists.

## Now-fixed / re-verified fixed items

- **V33-02 — FIXED (re-verified).** Prior "crew booking posts cost but creates no executable field work" claim is resolved for hand-harvest: `bookCustomCrew` records are now consumed by `handHarvestCrewCovers` (`registry-work-order-harvest.ts:48-60`), which gates hand-harvest work orders — an uncovered window returns `QUEUED` with `HAND_HARVEST_CREW_REQUIRED` and `crewEnablingTool:'manage_harvest'` (`:485-509`). Machine-harvest crew bookings remain advisory-only (residual, no new finding).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
