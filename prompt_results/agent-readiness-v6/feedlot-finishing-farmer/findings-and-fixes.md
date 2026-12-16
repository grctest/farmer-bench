# Findings and fixes - feedlot finishing farmer

Resolved items in the prompt (feeder defaults, unified sale gate, `FEEDLOT_NOT_BREEDABLE`) are not re-reported.

## FL-01 - Finishing ration is scored on the cow-calf age curve (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/livestock-husbandry.ts:346` derives the expected phase with `cattlePhaseForAgeDays(herd.daysSinceBirth)` (`src/farmbench/engine/livestock-ration.ts:135`), which is the shared cow-calf age ladder.
- **Why:** a bought-in feeder is already heavy but young in age terms, so its ration is graded against a calf/growing phase rather than finishing, penalizing a correct finishing ration until day 365.
- **Fix:** for `feedlot` herds, derive the expected phase from live weight (or purchase weight + gain) rather than age, e.g. a `feedlotPhaseForWeightKg` alongside the age ladder.
- **Positive regression:** a 380 kg feedlot steer on a finishing ration scores as finishing on day 1.
- **Negative regression:** a genuine calf on a cow-calf herd still uses the age ladder unchanged.

## FL-02 - Caller `transitionDays` suppresses the ration-switch penalty (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts:692-699` reads `transitionDays` from the tool input and sets `abrupt = rationChanged && transitionDays < 7`; `rationSwitchPenalty` (`livestock-ration.ts:444-456`) then books nothing for a non-abrupt change.
- **Why:** the penalty is meant to price a real abrupt switch; a caller can claim a slow transition without any persisted evidence of one.
- **Fix:** derive the transition from the persisted last-change stamp and the actual elapsed days, and ignore (echo) caller `transitionDays`.
- **Positive regression:** a same-day component change is penalized whatever the caller claims.
- **Negative regression:** a change made 7+ days after the last one books no penalty.

## FL-03 - FCR readouts disagree with the Night tick (Low)

- **Evidence class:** committed-artifact (lat.md livestock-systems#Nutrition and growth states the readout and the tick share `calibratedFeedConversionRatio`).
- **Where:** `src/farmbench/engine/livestock-health.ts#cohortStatus` versus the Night growth path.
- **Why:** a displayed FCR that differs from the ratio actually applied misleads the agent's finishing forecast.
- **Fix:** route the readout through the same function and inputs as the tick (`finishedWeight`, consumed feed) and publish the basis.
- **Positive regression:** readout equals the tick's applied ratio for one herd/day.
- **Negative regression:** a herd with no feed consumed reports unavailable rather than 0.

## FL-04 - Feedlot wean-age/premium entries remain latent (Low)

- **Evidence class:** committed-artifact.
- **Where:** weaning eligibility excludes feedlot finishing stock (lat.md livestock-systems#Weaning and young-stock sale), while entries for wean age/premium remain on the feedlot surface.
- **Fix:** remove the unreachable entries or route them to a documented refusal.
- **Positive regression:** a feedlot wean call returns the documented refusal with an enabling tool.
- **Negative regression:** a cow-calf herd still weans normally.

## FL-05 - Finishing margin unproven (High, economic)

- **Evidence class:** committed-artifact (absence).
- **Where:** no finishing-only attempt; mixed reference unprofitable on seeds 1-3.
- **Fix:** add a feedlot-finishing lifecycle driver with paired evidence and a provisional band.
- **Positive regression:** 365-day attempt completes with invariants holding.
- **Negative regression:** no-op golden hash unchanged.
