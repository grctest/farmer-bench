# 12. Profit, invariants and repeatability.

## Scope

Reconcile a fixed-seed 365-day year through diesel purchases at the quoted tiers and delivery fees, bulk discounts, elevator premium, fuel burn by machine, heated-trough energy and water maintenance, storm/flood damage and repair, and condition-driven resale. Repeat a second year to prove price, freeze, condition and reserve memory are durable, and prove guard paths fail safely (empty tank, frozen water, flood, broken pump). Do not infer utility profitability from the scripted reference or one seed.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| Fuel burn posts once (on-tank: at refuel; no-tank: per order) | `postWorkOrderCosts` (`scheduler/index.ts:2160`) skips fuel for on-tank machines; `refuel` posts `fuel_expense` | source-verified | Passes |
| Diesel purchase pricing is the live ladder | `dieselQuoteCentsPerL` + `fuelDeliveryCostCents` + `refuel` pump | source-verified | Passes (with the FTW-07 floor caveat) |
| Heated-trough energy + water maintenance | heater 3500c one-off; `trough` 600c ice-breaking; water test fee; treatment per head; thaw per hour | source-verified | Partial — no recurring water power/harvest cost (FTW-05) |
| Storm/flood damage + repair | `applyStructureWeatherDamage`, `applyFloodAssetExposure`, `repair_structure` | source-verified | Passes at source; repair reachability gap (FTW-03) |
| Condition-driven resale | `resaleValueAtCondition` / `structureResaleValueAtCondition` | source-verified | Passes |
| Price/freeze/condition/reserve memory across year boundary | Durable on `state`: diesel lots, `scheduled` (`dueYearIndex`), `structures.condition`, `waterQuality`, `waterOps.heatedTroughs`, `machine.fuelTankL` | source-verified | Passes by state shape; no reset between years |
| Guards fail safely (empty tank, frozen water, flood, broken pump) | `dry` pause, `STOCK_WATER_FROZEN`, `protect_flood_assets`, `failedAssetStamp` | source-verified | Passes at source, except missing-tank crash (FTW-01) |
| `assertStateInvariants` after each tool | `dispatcher.ts:1660` and `runTick` (`tick.ts:122`) | source-verified | Passes |
| `scoreFarmRun` includes both utilities | `computeNav` structures bucket + `environmentalQuality.structureConditionCents` | source-verified | Passes |
| Fixed-seed 365-day profitability | Not run | — | **Not verifiable** in this pass |

## Source-only 365-day reconciliation sketch (not a probe)

- The opening 1000 L of diesel (`L-001`, 120000c value) is consumed at the burn rates of the machines actually used; a 60-head layer flock plus field work needs an unknown number of litres, so the purchase count cannot be derived without a run.
- At the published ladder, 1000 L delivered costs `1000 × (120 + 15) × 0.95 = 128250c` (5% tier, 112.5c/L net of discount after fee), i.e. the opening lot's book value of 120000c is below replacement. The 5% tier is only reachable for a 1000 L order on a tank that has ≥1000 L free (the opening tank has 1000 L, so the first 1000 L order fills it exactly, `1000 + 1000 = 2000`).
- The live leak settlement (`tankLeakLossLitres`) returns 0 for any condition ≥ 40, so the opening condition-80 tank has no nightly leak cost; below 40 it loses `(40 - condition) * 2` L per night and posts 850c/L containment + 1200c/L cleanup, while the litres are net-restored in the same tick (FTW-10/FTW-14). A damaged tank therefore carries a real cash cost, but not a fuel-loss cost.
- The utilities carry NAV of 800000c combined at opening and can never be rebuilt; selling them realises 746000c net (276000 + 470000) after commission/transport.

## End-to-end trace

- **Exposed**: the full tool surface above.
- **Reachable**: all utilities are present at opening; the herd and fleet are present.
- **Executed**: tick system order (weather → events → machinery → scheduler → livestock) carries the fuel/water state each phase.
- **Effective**: the burn/reserve/freeze/resale logic is source-live.
- **Observable**: `buildObservation` covers fuel; herd detail covers water partially (FTW-06).
- **Settled**: ledger balanced; NAV buckets include both structures.
- **Repeatable**: state persists across the year boundary; no reset path was found.

## Findings

- FTW-01 (Critical), FTW-02 (High), FTW-03 (High), FTW-04 (Medium), FTW-05 (Medium), FTW-06 (Medium), FTW-07 (Medium).

## Status

- Evidence class: `source-verified` (+ limited in-process arithmetic)
- Runtime probe: not performed
- Economic result: **not re-probed**; no fixed-seed 365-day run was simulated, so utility profitability is not established.
- Outcome: **partially functional** technically; **not verifiable** economically.
