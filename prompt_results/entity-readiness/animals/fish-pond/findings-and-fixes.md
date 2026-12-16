# Findings and fixes - fish pond

## FP-01 - RESOLVED: pond drought water behaviour

- Evidence: `pondWaterSupplyL` (private) writes `waterDeliveredLToday`/`waterShortagePct` from `pondDroughtSeverity`; `advanceAquacultureNight` shares finite supply. Do not re-report as open.

## FP-06 - Grade-C fish lots are refused by the only fish outlet (High, open)

- Evidence: `src/farmbench/engine/animal-enterprises.ts#fishLotConsumptionBlock` blocks grade-C lots, and `sellFish` is the only fish outlet (source-verified).
- Impact: a poor-health harvest (grade C, 0.85 multiplier) can become unmarketable inventory with no documented disposal, stranding working capital.
- Fix: `src/farmbench/engine/animal-enterprises.ts#sellFish` - either accept grade-C at the 0.85 multiplier through a discount buyer, or expose a paid disposal path (mirroring `disposeExpiredGradedLot`) and name it in the `POND_HARVEST_READY`/grade alert.
- Regression: positive - a grade-C lot sells at 0.85 or disposes with a posted cost; negative - a grade-A lot is unaffected.

## FP-02 - Pond care requires a worker but reserves no capacity (Medium, open)

- Evidence: care needs an available worker; no chore reservation is recorded (prompt note; source shape).
- Fix: `src/farmbench/engine/animal-enterprises.ts#careForFishPond` - reserve owner/crew hours via `scheduler/capacity.ts` before charging 500c.
- Regression: positive - an exhausted crew blocks care; negative - a rested owner can care once per day.

## FP-04 - No named pond disease model behind numeric pressure (Medium, open)

- Evidence: disease pressure is a number with a paid treat visit; no named pathogen model exists (source shape).
- Fix: add a named pathogen list (mirroring `HERD_PATHOGENS`) in `animal-enterprises.ts` and have `treat_fish_pond` clear named cases.

## FP-F2 - No pond residue disposal or mass-balance invariant (Medium)

- Fix: extend `assertDiversifiedState` or a new `assertAquacultureState` to reconcile stocked + feed against harvested + mortalities within a tolerance, and persist residual sediment on harvest.

## FP-F3 - Feed is a flat stocking cost, not a ration (Low)

- Evidence: `FISH_FEED_CENTS_PER_FINGERLING` is charged at stocking; there is no over/underfeed state.
- Fix: if the brief intends overfeeding to foul water, add a per-pond feed rate to the Night tick; otherwise document the flat model.

## FP-F4 - The 500c/lb price is catalog-authoritative (RESOLVED premise)

- Evidence: `fishProvisionalPrice` resolves `fish-cents-per-lb` (500) from `PROVISIONAL_REGISTER` with a 500c fallback. Any 180c claim is historical. Do not re-report.
