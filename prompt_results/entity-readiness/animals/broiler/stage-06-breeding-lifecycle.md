# Stage 6 - Breeding and lifecycle timing, including too early and too late

**Entity:** `broiler`. **Scenario:** seed `farmer-seed-12`, `realism_v1`, 300 chicks, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** The 21-day hatchery seam, 63-day grow-out to 3.5 kg and the sale maturity gate are real, but overlapping batches share one herd age/weight clock that a new placement resets and a removal does not adjust (B-F02), and `weightAtAgeKg` jumps past day 63 (B-F04).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `manage_poultry` register/set/place/status; `buy_livestock` direct purchase. |
| Reachable | PASS | Registration, egg cost, housing capacity; broiler placement does not require a rearing phase beyond hatch. |
| Executed | PARTIAL | `advanceHatcheryNight` and `advanceLayerProgramNight` run from `labor-system.ts`; per-batch age is not persisted - only a herd maximum. |
| Effective | PARTIAL | 21-day incubation enforced; 63-day finish; 3.5 kg market on the curve; but a second batch inherits the first batch's herd clock.
| Observable | PASS | `poultryFlockObservation` batch/rearing state, days-to-molt, next actions; `IMMATURE_BATCH` with days/kg remaining.
| Settled / durable | PASS | Batches and herd stamps persist; `assertPoultryState` requires an age stamp for placed broiler batches.
| Repeatable | PARTIAL | A second batch is accepted, but it corrupts the first batch's herd-level age/weight.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Incubate | `setIncubatorEggs {eggs}` | registered cycle | `setIncubatorEggs` | 120c/egg, batches | n/a | <= 12 batches, <= 500 eggs | expected placement | cash debit | `poultry.ts#setIncubatorEggs` | source-verified |
| Hatch | Night | incubating | `advanceHatcheryNight` | fertility/contamination -> hatched | `labor-system.ts` | hatch stamps | `HATCH_COMPLETE` | none | `poultry.ts#advanceHatcheryNight` | source-verified |
| Place | `manage_poultry action=place` | reared batch | `placeChicks` | `head += hatched`; **broiler: `daysSinceBirth = 0`, `avgWeightKg = weightAtAge(0)` for the whole herd** | n/a | housing capacity; broiler age invariant | placement data | none | `poultry.ts#placeChicks` | source-verified |
| Grow | Night | placed batch | `advanceLayerProgramNight` | rearing -> finish at 63 d; **herd `daysSinceBirth` = max placed cohort age** | `labor-system.ts` | phase, shell | observation | none | `poultry.ts#advanceLayerProgramNight` | source-verified |
| Gain | Night | every herd | `cohortGrowthPotentialKg` | weight gain capped at 3.5 kg | `advanceHerdForTick` | `avgWeightKg` | cohort status | none | `livestock-health.ts#cohortGrowthPotentialKg` | source-verified |
| Maturity | sale | broiler outlet | `livestockSaleGate` | `IMMATURE_BATCH` until 63 d and 90% weight | n/a | age/weight | days/kg remaining | none | `livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Late sale | sale | broiler outlet | same | `lateSaleFeedWaste` after 63 + late window | n/a | n/a | flag | late discount | `livestock-processing.ts#applyLateSaleDiscountCents` | source-verified |

## Findings in this stage

- **B-F02 (High)** - `placeChicks` overwrites the herd-level `daysSinceBirth` and `avgWeightKg` for every batch in the herd, while `advanceLayerProgramNight` restores age from the oldest cohort but never restores weight. `removeHeadAndValue` reduces head/value but leaves `avgWeightKg` unchanged. Overlapping batches therefore corrupt growth, ration phase and market weight. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#b-f02).
- **B-F04 (Medium)** - `weightAtAgeKg('broiler', 64)` jumps to the 4.2 kg mature weight because `lifespanDays` equals `daysToMarket` (63), while the live tick caps gain at 3.5 kg. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#b-f04).

## Positive evidence

- Incubation is calendar-enforced; a batch cannot hatch early.
- `placeChicks` refuses `NOT_READY`, `ALREADY_CONTAINED` and housing overflow, and the broiler age stamp is required by the invariant.
- The 63-day market target is on the growth curve (`marketWeightKg 3.5`, `daysToMarket 63`) and the sale gate enforces a 63-day/90%-weight minimum for non-live outlets.
- A late sale is priced through `applyLateSaleDiscountCents`, not just a warning.

## Negative evidence / gaps

- **Source arithmetic:** a batch bought/placed on day 0 reaches 3.5 kg at day 63; five batches fit in 365 days (5 x 63 = 315) with 50 days of slack. The horizon is not a constraint.
- The herd-level clock cannot represent two broiler cohorts of different ages (B-F02).
- `weightAtAgeKg` and the live gain cap disagree after day 63 (B-F04).
