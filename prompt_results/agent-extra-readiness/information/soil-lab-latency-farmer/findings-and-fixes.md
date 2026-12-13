# Findings and fixes

Severity scale: **High** = a documented mechanism is dead or an agent is misled now;
**Medium** = advisory-only seam or unverified decision path; **Low** = robustness or
consistency. Every finding cites source symbols and caller chain. No runtime probe was
executed (`prompt_results/_rerun/RULES.md`).

## L1 (High) — The waterlogging sampling warning can never fire

**Evidence.** `assessSoilTestSamplingConditions` flags nitrate invalid when WFPS > 0.9
(`engine/soil-test.ts:assessSoilTestSamplingConditions`). The live caller supplies
`waterContentFraction = soil.waterMm / 1000` and `saturationFraction = soil.saturation`
(`tools/registry/field-work-advisory.ts:355-356`), so WFPS = waterMm / (1000 × saturation).
`waterMm` is capped at `fieldCapacityMm` by the soil invariant (`engine/soil.ts:250-260`),
and fieldCapacityMm / (saturation × 1000) is 0.46-0.58 across textures
(`CAPACITY`, `engine/soil.ts:159-166`; baselines `99-145`). The maximum possible WFPS is
therefore ~0.58.

**Caller chain.** `soil_test` handler (`tools/registry/field-work.ts:1147-1153`) →
`soilTestSamplingConditions` → `createSoilTestRecord` →
`assessSoilTestSamplingConditions`.

**Impact.** One of the three published "bad sampling fails closed" conditions is unreachable; nitrate can never be invalidated for waterlogging from live state, and the doubled
uncertainty it should trigger never happens.

**Fix.** Compute WFPS from the pre-drain/ponded water the soil model already derives
(`SoilWaterUpdate.preDrainWaterFilledPoreSpace`, `engine/soil.ts:60-99`) or from
`waterMm / saturationWaterMm` against a realistic threshold (e.g. 0.9 of field capacity
fraction), and add a test that a saturated field produces the warning and multiplier 2.

## L2 (Medium) — `scout_field_visit` cannot vary sampling conditions

**Evidence.** `soilTestSamplingConditions` reads only completed fertilize work orders,
manure records, `soil.waterMm`/`saturation` and seeded weather
(`field-work-advisory.ts:291-359`). `scout_field_visit` appends scouting history and charges
cash/hours (`tools/registry/info-economy.ts:591-...`), and nothing in that handler touches
soil water, application history or the soil-test condition inputs (source scan; the only
reader is `field-work.ts:1147`).

**Impact.** The prompt's instructed experiment ("vary sampling conditions with
`scout_field_visit`") cannot be performed; an agent that follows it sees no change and may
conclude conditions are inert.

**Fix.** Either record scout moisture/observation data that feeds
`SoilTestSamplingConditions` (with a bounded effect), or document that conditions change
only with real farm actions (fertilizer, manure, irrigation, weather) and remove the
scouting claim.

## L3 (Medium) — Displayed nitrate credit is not the applied credit

**Evidence.** `get_soil_report` publishes `nitrateCredit` from
`soilTestNitrateCredit` (`observe.ts:948-1044`), while Night settlement applies
`min(creditedKgHa, measuredKgHa − soil.nitrateNitrogenKgHa)` and stores the *full*
`creditedKgHa` in `nitrateCreditSettlement` (`engine/soil-test.ts:527-575`). Neither the
settled/applied amount nor the settlement stamp is exposed in the report.

**Impact.** An agent can see a credit of X and add X of N, while the soil already received at
most X minus the pre-existing nitrate (or none). That is a double-counting risk, and the
stored settlement field overstates what was applied.

**Fix.** Store `appliedKgHa` (not just `creditedKgHa`) on the settlement record, expose it in
`get_soil_report` with `settledAt`, and have recommendation reads subtract the applied
credit rather than the potential one.

## L4 (Medium) — The credit never changes an applied fertilizer rate

**Evidence.** `createFertilizerWorkOrder` warns when a requested rate is below the credited
recommendation but keeps the caller rate (`registry-work-orders.ts:1440-1480`);
`fertilise_field` accepts a caller `rate_lb_ac` and only reports `appliedNitrateCreditKgHa`
(`field-work.ts:1440-1452`); the MRTN band tool is read-only
(`observe.ts:756-800`). This matches the docs (`lat.md/precision-agronomy.md#Soil testing`:
"the agent remains responsible for general rate selection").

**Impact.** The delayed noisy value informs, but does not decide. The lens's "decision-relevant" check is satisfied only as a warning/readout, and no test shows an agent or tool acting on it.

**Fix.** Offer an explicit `useSoilTestCredit: true` mode on `createFertilizerWorkOrder`/`fertilise_field` that sets the rate from the credited recommendation (still overridable), and test the resulting work order rate at a fixed seed.

## L5 (Low) — `filedSoilTestForYear` returns the first matching test, not the newest

**Evidence.** `.find` over `field.soilTests` in sampled order (`engine/soil-test.ts:114-126`), used as ecosystem-market evidence (`engine/ecosystem-markets.ts:334-343`).

**Impact.** With several tests in one year, an older (noisier) test backs the claim even when a newer available one exists.

**Fix.** Sort by `sampledAt` descending before selecting, or document "any available test this year".

## L6 (Low) — `soilTestNitrateCredit` does not gate on availability

**Evidence.** The function checks analytes/bulk density/composites only
(`engine/soil-test.ts:soilTestNitrateCredit`); every in-repo caller checks
`soilTestResultAvailable` first (01-sampling-turnaround-availability.md), but the function is
also a public export (`public/engine.ts:831`).

**Impact.** A future caller can compute a credit from a pending test; the settlement path
would still gate it, but display/recommendation code could leak an early credit.

**Fix.** Either take a `clock` and return `null` until available, or rename to
`soilTestNitrateCreditForAvailableRecord` and document the caller contract; add a test.
