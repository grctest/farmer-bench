# Stage 13 — Profit, invariants and repeatability

## Verdict: Not verifiable (source structure only)

The ledger, NAV, scoring, invariant and multi-season rotation structures all
reference sunflower through the same generic crop machinery, and the units
are pounds/¢ per lb throughout. However, no fixed-seed 365-day run was
executed (not authorised), so no profitability or terminal-state claim is
made. The source-derived economics preserve units but the hive cost cannot be
paid without owning an apiary (F-03), and light missing fixture data is
recorded in the findings.

## Evidence matrix

| Gate | Public surface | Handler / engine mutation | Night/tick caller | Persisted truth | Observation / alert | Settlement / scoring | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|
| Seed input | `buy_seed` (inputs) | `seed-sunflower` product; 22,000 seeds/ac | plant completion | inventory / seed lot | `get_inventory` | cash debit | `catalog/data/products/seed.json` | source-verified |
| Fertility / lime | `fertilise_field`, lime | soil N/P/K & pH | completion | soil pools | nutrient status | cash / input | `engine/fertilizer.ts#fertilizerNutrientApplication` | source-verified |
| 143 L/ha reference | `get_crop_guide` | `fs25_reference_seed_rate` provenance only | — | catalog | guide note | not priced | `catalog/data/crops/sunflower.json` | source-verified |
| Fuel / machinery | machinery/field work | `machinePhysicsForOrder` → hours/fuel/wear | completion | machine hours, fuel | machinery status | ledger fuel | `engine/crop-operations.ts#machinePhysicsForOrder` | source-verified |
| Hive cost | `manage_bees` | no rent-in; only own apiary | — | — | `manage_bees` hint | no external hive cost path | `tools/livestock/registry-apiary-contracts.ts` | source-verified |
| Drying / freight | `manage_storage`, `haul_load` | drying fee + shrink; freight | Night/sale | lot, ledger | storage status | cash | `engine/drying.ts#estimateDrying` | source-verified |
| Insurance | `get_insurance_status` | RMA profile day 165 | claim | policy | policy status | indemnity | `engine/calibrated-finance.ts#RMA_CROP_PROFILES` | source-verified |
| Receivable / cash | sale tools | `sellSpotLot` → ledger; `postLedgerEntry` | sale | ledger + lot | observation | cash per lb | `engine/markets.ts#sellSpotLot`, `engine/ledger.ts#postLedgerEntry` | source-verified |
| NAV / scoring | `get_score` / observation | `scoreFarmRun`, `growingCropValueCents`, `cropAssetValues` | — | fields, inventory | score readout | NAV includes growing and lot value | `engine/scoring.ts#scoreFarmRun` | source-verified |
| Invariants | every tick | `assertStateInvariants` | `runTick` | whole state | — | rejects invalid | `engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Rotation memory | second season | `fieldHistory` retained 4 seasons; shared Sclerotinia | harvest/plant | `fieldHistory` | `rotationPathogenPressure` | quality factor | `engine/field-history.ts`, `engine/crop-quality.ts#rotationPathogenPressure` | source-verified |
| Stubble / residue | second season | `stubble_crop` residue 0.9; mulch bonus | harvest/plant | field residue stamps | status | next-year establishment | `engine/crop-completion-harvest.ts` | source-verified |

## End-to-end trace (source-derived)

- **Inputs.** A 22,000 seeds/ac planting buys `seed-sunflower`; the
  fertiliser path applies N/P/K at the catalog rate (50 lb/ac N reference is
  published, not enforced). `machinePhysicsForOrder` derives field-work hours
  and fuel from implement geometry. The `143 L/ha` figure is catalog
  provenance/label only and does not set the planted population.
- **Economic arithmetic (source-derived, not a run).** A 2,200 lb/ac ceiling
  at 25¢/lb is $550/ac gross; after the 0.9 final-stand fraction a full
  potential stand is 1,980 lb/ac = $495/ac gross before discounts, drying,
  shrink and grade. Costs come from the catalog-like input prices and the
  machinery model; no fixed-seed run was executed to produce a net figure.
- **Sale / ledger.** `sellSpotLot` decrements the lot and posts a
  `postLedgerEntry` cash/crop-sales pair; the same persisted lot value feeds
  NAV through `cropAssetValues` and `scoreFarmRun`. Soil and inventory
  invariants run each tick.
- **Second season.** `fieldHistory` is retained for the latest four seasons,
  deduplicated per crop-year, and read by `rotationPathogenPressure` and
  `refinedRotationQualityFactor`, so a previous sunflower or dry bean
  penalises the next Sclerotinia host and the residue/stubble stamps survive
  into the next planting.
- **Guard paths (source-verified, not run).** Late planting takes the
  `FINAL_PLANTING_VOID_FACTOR` 0.7 and day-165 RMA deadline; untrafficable
  planting is refused; a broken combine is held out of service via
  `applyHarvestDowntime`; a damp lot goes through wet-bin and oilseed
  self-heating shrink. All of these are refusal/settlement code paths — none
  was exercised in a live dispatcher.
- **Economic test of the hive.** Because F-03 has no hired-hive route, the
  prompt's "paid hive boost raises realised yield enough to justify its cost"
  cannot be tested on a sunflower-only farm. An owned apiary places colonies
  and the pollination factor (max ±7.5%) applies, but the cost lives in the
  apiary enterprise.

## Findings (this stage)

- F-03 (High): hired-hive cost/benefit loop unreachable for a sunflower-only
  operation.
- Runtime profitability and the 365-day terminal state: not verified.

## Stage conclusion

The technical plumbing for cash, ledger, NAV and invariants is present and
uses pounds correctly. Economic viability is not proven and cannot be settled
from source alone; the missing paid-hive path also blocks the prompt's
cost-benefit test.

