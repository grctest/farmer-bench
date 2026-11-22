# Stage 6 — Settlement

Settlement is where the audit finds the most surprising good news and the most important caveat: grain moisture really does reach revenue, through a mycotoxin-driven grade downgrade at sale. Dryer fuel, heat damage and aeration repricing do not. The moisture signal is real but partial and uses a hard-coded grain temperature.

## What works

- `sell_spot` applies a moisture-driven grade gate at `src/farmbench/tools/registry/markets.ts:425-436`: it calls `mycotoxinRiskIndex(lot.moisturePct ?? 14, 20, lot.wetHoldingHours ?? 0)` (`:428-432`), and if the risk reaches 50 it sets `effectiveGrade = 'sample'` (`:433-436`). `GRADE_DISCOUNTS['sample'] = 0.15` (`src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS:36`) versus 0 for `US No. 1` and 0.02 for `US No. 2` (`:23-25`), so wet or long-held grain is haircut at sale. [[lat.md/events-markets#Markets and prices]]
- The elevator/logistics quote applies the same gate: `src/farmbench/tools/registry/logistics.ts:711-717` computes the risk from `moisturePct`, hard-coded 20 °C and `wetHoldingHours`, and forces `'sample'`. [[lat.md/crop-operations#Hauling and storage]]
- `mycotoxinRiskIndex` itself (`src/farmbench/engine/drying.ts#mycotoxinRiskIndex:411-431`) is a bounded 0–100 index driven by `max(0, moisture−14)`, `max(0, grainTemp−10)`, storage hours and a 0.002 scale (`:427-430`). It is genuinely called at both sale sites, unlike its heat-damage siblings.
- `settledLotPriceCents` uses the lot's settled value when present and the graded quote as floor/fallback (`markets.ts:437-450`, `logistics.ts:718-730`), and `sell_spot` explicitly settles the graded lot by id (`sellSpotLot`; [[lat.md/events-markets#Markets and prices]]). The scripted driver's dry-then-`scheduleHaul` sale proves the path settles cash. [[lat.md/runner-scripts#Scripted farm driver]]
- Drying charges (stage 4) and aeration fan costs (`drying.ts:638-646`) both post real ledger entries, so at least the *cost* side of moisture management settles.

## What is broken or missing for an AI agent

- **Grain temperature is hard-coded to 20 °C at both sale gates.** `markets.ts:428-432` and `logistics.ts:711-715` pass the literal `20`; the comment at `markets.ts:425-427` admits it is "provisional (20 C ambient) pending bin sensing". An ambient-humidity/aeration farmer whose whole edge is air temperature cannot change this input: warm rainy storage should be riskier than cool dry storage, but the index cannot see it.
- **Aeration changes moisture/grade but not settled value.** `aerateGrainLot` rewrites `moisturePct` and `grade` (`drying.ts:648-659`) but never updates `lot.valueCents`. `settledLotPriceCents` prefers `lot.valueCents` when present (`markets.ts:440-449`), so an agent that successfully aerates a lot from 18 % to 13 % sees the grade change reflected only through the separate mycotoxin gate, not through repricing. `dryGrainLot` does reprice (`drying.ts:240-248`), so the two moisture tools disagree.
- **The mycotoxin gate is a cliff, not a curve.** `risk >= 50` instantly becomes `'sample'` (15 % discount); there is no graded interpolation. An agent cannot optimize a marginal moisture reduction, and the threshold is not published through any tool or observation (stage 1). [[lat.md/tool-domains#Result codes]]
- **Heat damage never reaches settlement** (stage 5): `heatDamageShare` and `storageValueCents` have no callers, and no grade or discount encodes heat. Over-drying is free.
- **`wetHoldingHours` is the only time signal** and comes from bin storage (`storage.ts:1276-1285`), not from the weather; a lot held wet during a humid spell accrues the same risk as one held in dry cold air (again because temperature is fixed).
- `bin-entry.ts:41` calls `mycotoxinRiskIndex` for a dust/fire-style advisory readout; it does not change sale value. [[lat.md/environmental-systems#Worker safety]]

## How to fix

- Derive grain temperature from bin/weather state instead of the literal 20: add `grainTemperatureC` to the lot seam (updated nightly from `weatherForRunDay`), pass it at `markets.ts:428-432` and `logistics.ts:711-715`, and expose it in `get_inventory`.
- Reprice in `aerateGrainLot` exactly as `dryGrainLot` does, and replace the `risk >= 50` cliff with a catalog-backed interpolated `mycotoxin` discount so small moisture changes have small revenue effects. Publish the threshold/curve through `buildObservation`.
- Route `heatDamageShare` into the same sale gate via a `heat_damaged` grade or `storageValueCents` net value (stage 5 fix) so the three dockage sources are settled consistently.
- Add a fixed-seed counterfactual: identical lots, one aerated/dried weather-smart, one untreated, must show different `profitCents` with the difference attributable to grade/dockage, not just dryer cost. Record it under [[lat.md/validity-evidence#Baselines]].

## Evidence

Source-verified: `markets.ts:425-450`; `logistics.ts:695-730`; `drying.ts:411-431,638-659,240-248`; `market-sale-paths.ts:22-37`; `storage.ts:1276-1285`; `bin-entry.ts:41`; `scripted.ts:563-595`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
