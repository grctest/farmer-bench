# Stage 13 — Profit, invariants and repeatability

## Scope checked

Full-year reconciliation: 2.5 bu/ac seed at 32 lb/bu, 60 lb/ac N, P/K, lime, crop
protection, 340 L/ha planting, fuel, drying, freight, insurance, hired custom work,
graded 400¢/bu grain sale (plus straw), receivables/inventory/NAV; low 32 lb/bu and
90 bu/ac ceiling; second-season rotation memory; guard paths; separation of technical
support from profitability.

## Evidence matrix

| Gate | Surface | Registration / availability | Handler / mutation | Persisted state | Observation / ledger | Source symbol | Class | Result |
|---|---|---|---|---|---|---|---|---|
| Seed/lime/N/P/K costs | `order_input`, `fertilise_field`, `lime_field` | field work / input | seed 2.5 bu/ac × 45¢/bu; N reference 60 lb/ac; P/K uptake; lime | inventory/soil | ledger | `catalog/data/products/seed.json`, `nutrient-recommendations.ts` | source-verified | Pass (source arithmetic) |
| Crop protection | `spray_field` | field work | `CROP_PROTECTION_LABELS` seed/chemical cost; PHI/REI | spray record | ledger | `crop-operations.ts#applySprayWorkOrder` | source-verified | Pass |
| Fuel/planting ops | `plant_field` | machine | `machinePhysicsForOrder` (340 L/ha reference, fuel, wear) | machine hours/fuel | ledger | `crop-operations.ts#machinePhysicsForOrder` | source-verified | Pass |
| Drying/freight | `manage_storage`, `haul_load` | storage/hauling | drying fuel/fee; freight | lot/cash | ledger | `drying.ts#estimateDrying`, `haul` paths | source-verified | Pass |
| Insurance/custom work | insurance + contractor | tools | `insurance-engine.ts`; `CUSTOM_CREW_COST_CENTS_PER_DAY` | policy/booking | ledger | `engine/insurance-engine.ts`, `harvest-logistics.ts` | source-verified | Pass |
| Grain sale / receivables / NAV | `sell_spot` etc. | markets | 400¢/bu reference; grade/moisture/contract; `postLedgerEntry`; `scoreFarmRun` NAV | cash, inventory, receivable | ledger/score | `market-sale-paths.ts#settledLotPriceCents`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` | source-verified | Pass |
| 32 lb/bu & 90 bu ceiling | units/catalog | — | `BUSHEL_WEIGHT_POUNDS.oats = 32`; yield capped at 90 | lot quantity | readout | `core/units.ts`, `catalog/data/crops/oats.json` | source-verified | Pass |
| Rotation memory next year | field history | — | `fieldHistory` persists; `rotationPathogenPressure`/`refinedRotationQualityFactor` re-read | `field.fieldHistory` | next-season limiters | `crop-quality.ts#rotationPathogenPressure`, `field-history.ts` | source-verified | Pass |
| Guard paths | work orders / markets | — | frozen seedbed, untrafficable, combine mismatch, wet bin, severe gate each fail safely | — | refusal codes | see stages 4–12 | source-verified | Pass |
| Invariants | dispatcher/tick | — | `assertStateInvariants` runs on every accepted tool and tick | — | throws | `engine/state/invariants.ts#assertStateInvariants` | source-verified | Pass |

## End-to-end trace

1. **Exposed** — one tool per loop action; no separate oats-only economy concealment.
2. **Reachable** — a full season is expressible with public tools (seed→fert→plant→
   monitor→harvest→dry/store→sell) using the catalog windows and day-120 deadline.
3. **Executed** — each work order posts once (idempotent order id) and binds resources
   or queues with an activation path; Night runs storage spoilage and contract
   settlement; `runTick` advances the four phases.
4. **Effective** — 2.5 bu/ac at 32 lb/bu converts correctly; 90 bu/ac caps yield; 60 lb/ac
   N is the published reference; 400¢/bu spot is engine-quoted; grade/moisture/contract
   terms change realized cash.
5. **Observable** — `get_field_status`, `get_crop_guide`, `get_nitrogen_guidance`,
   `manage_storage`, `manage_harvest` and quote/ledger reads disclose the path.
6. **Settled/durable** — cash, receivables, inventory, NAV and score reconcile through
   `postLedgerEntry`/`scoreFarmRun`; invariants guard snapshots across the year boundary.
7. **Repeatable** — rotation memory and stubble/residue state persist into season two;
   guard paths (late/frozen planting, untrafficable field, broken combine, wet/mouldy
   bin) fail safely without minting cash.

## Assessment

**Technical support:** the loop is largely implemented and source-verified, with the
gaps recorded in stages 1–12 (F-01 … F-09). **Economic viability: not established.**
No fixed-seed 365-day `oats` run was executed; no seed-1 or generic reference
profitability is asserted for oats. Source arithmetic cannot prove dispatcher success.
