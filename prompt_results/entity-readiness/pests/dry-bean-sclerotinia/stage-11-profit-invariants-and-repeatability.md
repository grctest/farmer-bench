# Stage 11 — Profit, invariants and repeatability

**Stage verdict: Partially functional.** The click-and-tick accounting, resistance memory and invariants are sound; the fixed-seed 365-day dry-bean season fails to mature on almost every permitted planting date (SCL-01), and the harvest grading haircut overstates the loss relative to the published profile (SCL-05).
Evidence: source-verified plus source-derived arithmetic. No dispatcher run.

## Technical support

- **Pressure -> persisted state -> settlement:** confirmed once (`pests.ts`, `crop-zones.ts`, `agronomy.ts`, `crop-completion-harvest.ts`). See stage 4.
- **Treatment cost:** 3,200¢/acre is charged from the profile at Night via `pestTreatmentChargeCents`, not from the caller.
- **Resistance carryover:** completed work orders are not pruned and `fieldMoaResistance` rebuilds per-mode resistance across years; mechanical passes give relief (`agronomy.ts:535-645`).
- **Invariants:** `runTick` (`tick.ts:104-125`) runs `assertSummaryInvariants` every tick and `assertStateInvariants` when validated; the dispatcher re-asserts (`dispatcher.ts:1660`); `facade.ts` also asserts. `infectionPressure` is an optional stand field, so its presence does not change the invariant contract.
- **Durability:** the infection telemetry, `settledPestProfileId` and harvest factor are plain `FarmState` values; they survive the next tick, phase and year boundary. `scoreFarmRun` sees harvested inventory at its settled value.

## Economics (source-derived, seed 1, standard ruleset)

From the dry-bean catalog row (`2000 lb/ac`, `35¢/lb`) and the profile (`3200¢`, `0.6`, `0.25`):

- crop value per acre = 70,000¢
- break-even pressure = 3200 / (70,000 × 0.25 × 0.6) = **0.3048**
- at pressure 1.0 the treatment prevents 10,500¢ of loss for 3,200¢ (net +7,300¢); at the threshold it just breaks even
- because the unsprayed timing grade takes 40% of value at pressure ≥ 0.55 (`crop-quality.ts:2287-2289`), the realised avoided loss can be up to 28,000¢/ac, not 10,500¢; the threshold mathematics and the realised loss disagree (SCL-05)

## Fixed-seed season feasibility (source-derived arithmetic)

Using exported pure functions with the fixed experiment record (seed 1/2/3, `dailyWeather`, `gddForDay(10, tMin, tMax, 30)`, dry bean's `to_maturity_c_days = 1100`; dry bean is day-neutral so the agronomy solar modifier is not applied — `agronomy.ts:300-305, 1412-1420`):

| Seed | GDD May 15 → Oct 20 (d135-293) | GDD May 15 → Dec 31 (d135-365) | Mature (0.95 × 1100 = 1045) planting days in May 15–Jun 20 |
|---|---|---|---|
| 1 | 1,060 | 1,060 | 135–136 only |
| 2 | 1,038 | 1,038 | none |
| 3 | 1,063 | 1,063 | 135–136 only |

Consequences: with any planting date after May 16 (seed 1/3) the stand never reaches `mature` within the year, so `harvest_field` cannot run and the sclerotinia harvest loop cannot complete. On seed 2 dry bean never matures at all in the year. No dry-bean varieties are shipped (`varieties/varieties.json` has none), so the 1,100 c-day target cannot be shortened by variety selection. This is an impossibility established by source arithmetic, not a dispatcher observation.

## Repeatability

- A second dry bean season on the same field keeps the prior work orders (resistance) and `fieldHistory` (inoculum) and would repeat the same loop — **if** planted on the first one or two days of the window per SCL-01.
- `assertStateInvariants` is expected to hold across the boundary because the added fields are optional stand fields; this is source-verified as a contract, not runtime-probed.
- Weather-washed or cut-rate sprays still receive full protectant credit (SCL-02), so the "saved versus taken" comparison is not honest without fixing that.

## Evidence matrix

| Gate | Claim | Source symbol | Class | Result |
|---|---|---|---|---|
| Cost posted once | `settleAgronomyCharges` + ledger tag dedupe | `agronomy.ts`, `weedCompletionCharges` | source-verified | pass |
| Resistance persists | `priorYearSpraysByMode` | `agronomy.ts:535` | source-verified | pass |
| Invariants every tick | `assertSummaryInvariants` / `assertStateInvariants` | `tick.ts:104-125` | source-verified | pass |
| Second season reachable | warm-season crop can mature within 365 days | `crops/dry_bean.json`, `phenology.ts:184-193` | source-derived arithmetic | **fail (SCL-01)** |
| Economic consistency | realised loss matches the profile cap | `crop-quality.ts:2287` vs `pestTreatmentDecision` | source-derived arithmetic | **fail (SCL-05)** |
| Honest spray credit | washout/rate affect settlement | `HarvestSprayRecord` | source-verified | **fail (SCL-02)** |
