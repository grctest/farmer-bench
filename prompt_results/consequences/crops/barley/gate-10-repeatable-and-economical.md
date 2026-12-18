# Gate 10 — Repeatable and economical (barley)

Verdict: **Not verified / Partial.** Guard paths fail as coded rejections rather than throws by source inspection, and a second season is structurally possible after a harvest, but no second season was executed (no runtime probe authorized). The malting economy is not viable as wired because the premium is unreachable in the standard opening.

Run identity: seed `1`, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 730-day horizon for the second season, `realism_v1` for zone/weather seams. Runtime **not re-probed**.

| Trace item | Evidence |
|---|---|
| Public tool/action and schema | Second-season `plant_field`, `fertilise_field`, `harvest_field`, `manage_storage`, sale tools. |
| Registration / availability predicate | Phase-gated; replant needs a failed stand, otherwise the field must be clear (`registry-work-order-planting.ts:848-854`). |
| Handler | `createPlantingWorkOrder:661`; `createZonedPlantingWorkOrder:1800`; harvest `:233`; storage `storage.ts`. |
| Engine mutation | `plantZone:485`, `settleZonedHarvest:307`, `harvestZone:1229`, `advancePhase` rollover. |
| Scheduler / Night caller | Scheduler completion split; Night storage and finance passes. |
| Persisted state | Field history (4 seasons), stand zones, lots, ledger, `harvestSummaries` (whole-field only), `proteinInputs` (never cleared), bin state. |
| Observation / alert | Field/zone status, notices, NAV. |
| Recovery action | Harvest/terminate, rotate, dry. |
| Buyer / disposal gate | `settledLotPriceCents:476`; malting contract `specialty-contracts.ts:456`. |
| Ledger / NAV settlement | `computeNav:1032`; `forcedLiquidationNav:1242`; `scoreFarmRun:1291`. |
| Exact source symbol | `src/farmbench/engine/clock.ts#advancePhase:100-131`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`. |
| Evidence class | **Source-verified** for structure; **not verified** for a real second-season run. |

## Technical support

- The clock rolls at day 365 without clearing crop, lot or ledger state (`clock.ts:122-130`), so a second season starts inside the same state.
- A harvested barley field is clear (`applyHarvestFieldChanges` removes `cropStand`; zoned harvest marks the zone harvested) and can be planted again; history is bounded to four seasons (`withFieldHistory:45`).
- Guard paths reviewed return coded rejections: occupied field `FIELD_OCCUPIED`, pending work `FIELD_CROP_WORK_PENDING`, untrafficable `FIELD_NOT_TRAFFICABLE`, cold seedbed `COLD_SEEDBED_ZERO_YIELD`, post-root plow `PLOW_REQUIRED`, replant economics `REPLANT_REQUIRED`, severe-moisture sale `ELEVATOR_REJECTED`, settlement retry `ALREADY_SETTLED`.
- **Cross-season defect:** `proteinInputs` is never cleared, so a second barley season inherits the first season's N program (see finding F6). In a zoned run it is never written at all.

## Economic result

Source-derived catalog arithmetic (not realized):

| Case (95 bu/ac ceiling, 450 ¢/bu reference) | ¢/bu | ¢/ac |
|---|---|---|
| Malting contract (450 + 150) | 600 | 57,000 |
| Feed fallback after failed malting spec (450 − 40) | 410 | 38,950 |
| Feed grade haircut (12%) | 396 | 37,620 |
| Sample grade haircut (15%) | 382.5 | 36,338 |
| Barley moisture dock at >15% | −18 | −1,710 |
| Elevator drying fee, 18%→13.5% at 8 ¢/bu/point | — | −3,420 |

- To reach 12.5% protein from a 20 lb/ac soil supply needs 196.36 lb/ac effective N, i.e. about 176 lb/ac pre-plant or 110 lb/ac top-dressed; at 55 ¢/lb N that is about 9,680 ¢/ac (pre-plant).
- The malting premium (14,250 ¢/ac) would cover that N, but in the standard opening no lot can grade malting, so the N spend buys only yield, not premium.
- Support costs (owner hours, seed 90 lb/ac × 50 ¢ = 4,500 ¢/ac, fuel, drying, freight) are separate from the premium and are charged whether or not the malting claim exists.
- A second season is economically repeatable only if the field is harvested; an unharvested stand blocks planting and carries a growing-crop NAV that the forced basis haircuts at `PROVISIONAL_GROWING_CROP_HAIRCUT` (0.85).
