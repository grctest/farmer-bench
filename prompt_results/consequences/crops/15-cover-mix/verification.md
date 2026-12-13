# Verification — cover mix

## Method

- Source-only audit. No tests, lint, typecheck, `lat check`, dispatcher probe or live provider was run (RULES.md). All checks below are source-derived.
- Shared context reused across the batch: `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/flowers.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, and the engine/tool sources cited per claim.
- Seeds 1/2/3 and the 730-day horizon are run-identity declarations; replay and year-boundary claims are proved from source, not from an executed run.

## Source-derived checks

| Check | Result | Evidence |
|---|---|---|
| `cover_mix` is a catalog id with null base price and 5,000¢/ac service credit | Pass | `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/data/crops/cover_mix.json` |
| Whole-field termination scales N by biomass | Pass | `applyCoverTermination`; `COVER_MIX_FULL_BIOMASS_KG_HA = 6178` |
| Service credit posts once per field-year | Pass | history watermark + `soilServiceCreditCents` memo dedupe |
| No sale path for cover_mix | Pass | `settledLotPriceCents` null-price refusal |
| Follower +2% quality / −0.05 weed pressure | Pass | `rotationQualityCreditEligibleSuccessor`, `rotationWeedPressure` |
| Intercrop N credit is biomass-independent | Fail (CM-01) | `terminateIntercrop` |
| Intercrop termination is free and unwatermarked | Fail (CM-02) | `terminateIntercrop` (`costCents: 0`), `plantIntercrop` re-seed |
| Intercrop path posts no service credit | Fail (CM-03) | no ledger call in `terminateIntercrop` |
| Intercrop planting is window/temperature gated | Fail (CM-04) | `plantIntercrop` |
| Late termination raises the seedbank via seed set | Not implemented (CM-05) | `advanceWeedSeedbank` caller in `agronomy.ts` |
| Seed-set/frost/deadline alerts exist | Fail (CM-06) | `intercropAlerts` |
| Residue-removal fate reachable | Fail (CM-07) | no tool threads `residueFate` |
| `terminate_intercrop` bound-order branch works | Fail (CM-08) | `registry/intercropping.ts` tool 153 → `terminateIntercrop` |

## Replay and year-boundary assertions

- Replaying a terminated cover order cannot double-post the service credit: the first completion writes the history row and the guard reads it before posting; the score reader also dedupes by memo key.
- At day 365, `advancePhase` only increments `yearIndex`/resets `day`; `cropStand`, `forageKgHa`, `residueKgHa`, `weedSeedbank`, `fieldHistory` and `serviceCreditPostedYearIndex` are untouched. An unterminated stand and its seedbank are inherited by the next crop year.
- `serviceCreditPostedYearIndex` is written but never read; the effective watermark is the field-history row. This is durable for a same-year duplicate but is not the documented authority.

## Explicit non-re-probed statements

- Dispatcher success for `plant_intercrop`, `terminate_intercrop`, `graze_cover_crop`, `terminate_crop` is source-traced only.
- Biomass/GDD trajectories (750 GDD at 0/25 °C) were not simulated; only the source formulas were checked.
- No authorized fixed-seed probe was available, so no runtime evidence class is claimed anywhere in this audit.
