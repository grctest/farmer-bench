# Findings and fixes - solar-radiation-generation farmer

Severity is judged for an AI agent playing a 365-day season through the public tools: can it see radiation, commit capital, settle revenue and be rewarded for a good year?

Counts: Critical 0, High 3, Medium 5, Low 3.

| Id | Severity | Summary |
|---|---|---|
| SR-01 | High | Settlement has no day gate: full 365-day sum on any call, once per year, advertised due day not enforced |
| SR-02 | High | `energyPaybackYears` ignores metered kWh, condition, floors and tariffs |
| SR-03 | High | No 365-day solar/energy profit comparison; persona lens is a power-availability proxy plus a static electricity lot |
| SR-04 | Medium | The "contract" is flat: constant 8 c/kWh tariff, frozen annual revenue, floor pays without generation, fixed 50% export share |
| SR-05 | Medium | Settlement reads realised weather for all 365 days (hindsight); the forecast has no consumer |
| SR-06 | Medium | `navDeltaCents` reports `-330,000` c/acre while the booked first-year NAV step is `-450,000` |
| SR-07 | Medium | Energy capital cannot pay back in one season (7.5-year ratio); a 365-day run is NAV-negative for energy |
| SR-08 | Medium | A site converted mid-season settles a full year; `installedDay` is not prorated |
| SR-09 | Low | Silent clear-sky fallback per missing weather day, no disclosure; `amesSolarAnchorGapMm` names an MJ value as mm |
| SR-10 | Low | `ENERGY_ECONOMICS` and meter profiles are provisional, not derived from the Ames anchor |
| SR-11 | Low | Metered per-site results (`lastSettledKwhGenerated`, solar total, condition) are stored but not published |

## SR-01 - Settlement is not gated by day

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/diversified-enterprises.ts:855-870` (`due` checks only `lastSettledYearIndex` and the once key), `:883-886` (`seasonSolarMj` defaults to the full 365-day total), `:981-1003` (site stamped settled). Tool: `src/farmbench/tools/registry/diversification.ts:261-296` (sums days 1..365 at 270-273). Advertised due day: `src/farmbench/tools/registry/diversification.ts:500`.
- **Why it matters:** on day 1 an agent can settle a whole year of revenue computed from weather it has not seen, and the site is marked settled, blocking a later call. The published `settlementDueDay: 365` is not the actual gate.
- **Exact fix:** in the tool or engine, reject `clock.day < ENERGY_SETTLEMENT_DAYS` with `{ enablingTool: 'advance_one_day', dueDay: 365 }`, or settle only elapsed days and carry a season-to-date total.
- **Positive regression:** settle on day 100 -> `SETTLEMENT_NOT_DUE` with no ledger entry and `lastSettledYearIndex` unchanged. **Negative regression:** settle on day 365 -> one posting per site-year and `ALREADY_SETTLED` on replay.

## SR-02 - Payback ignores metered output

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/diversified-enterprises.ts:379-382`; surfaced at `src/farmbench/tools/registry/diversification.ts:453-461` and in the conversion data (`:240-258`).
- **Why it matters:** a degraded, shaded or low-radiation site reports the same 7.5 years as a prime one; the number cannot guide a siting/capital decision.
- **Exact fix:** derive expected annual revenue from `capacityKw * performanceRatio * 365 * AMES_ANCHOR.solarMjPerM2PerDay / 3.6` split by `ENERGY_GRID_EXPORT_SHARE` and priced by the contract and export tariffs, times `energyCapacityFactor(condition)`, with a p10/p50/p90 band.

## SR-03 - No 365-day solar/energy profit comparison

- **Evidence class:** source-verified absence.
- **Location:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1006-1012` (the persona lens), `:609-646` (`powerLens`); no energy scenario in `src/farmbench/runner/scenario-library.ts` or driver in `src/farmbench/runner/lifecycle-drivers.ts`; `docs/reference/scripted-year-baseline.json` has no energy sites.
- **Why it matters:** the arm labels claim `sunny`/`low-radiation` but the transform changes `power.availabilityFactor` and one electricity lot value - not radiation, not energy settlement. Solar profitability is unmeasured.
- **Exact fix:** register a fixed-seed driver that converts a field, settles each year (or one year plus terminal NAV), and asserts a signed NAV gap between high- and low-solar seeds; replace the persona lens with a state transform that sets `energySites[].capacityKw` or the solar series.

## SR-04 - The contract is flat and the floor pays without generation

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/diversified-enterprises.ts:85-94` (frozen economics), `:908,969` (`catalogPowerPrices()` with no catalog -> 8 c/kWh from `src/farmbench/engine/power-system.ts:55-83`), `:913-928` (`max(floor, contractedKwh * price)`), `:282` (50% export share).
- **Why it matters:** no contract object or price exists; a site with zero generation still earns 24,000 c/acre-year; radiation below ~40% of anchor does not move revenue. The "varying electrons settle real revenue" claim holds only above the floor.
- **Exact fix:** persist per-site contract terms and resolve tariffs through them; either scale the floor with realised contracted kWh or document it as a guarantee and exclude it from radiation-attribution tests; expose `floorCents` and `meteredCents` separately in the settlement data.

## SR-05 - Hindsight settlement and an unused forecast

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/diversification.ts:270-273` (sums all 365 days), `src/farmbench/engine/diversified-enterprises.ts:825-838`; forecast at `src/farmbench/engine/weather.ts:620-681`.
- **Why it matters:** the settlement never depends on the agent's information at the call day, and no energy decision consumes the solar forecast, so the forecast confidence surface is decoration for this lens.
- **Exact fix:** settle only elapsed days (SR-01), and add a pre-conversion advisory comparing the forecast band with the Ames anchor.

## SR-06 - `navDeltaCents` does not match the booked step

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/diversified-enterprises.ts:384-398` (adds `annualRevenueCents`), `:791` (reported), conversion postings `:713-740`, structure resale `:752-765`.
- **Why it matters:** the agent is told the conversion is `-330,000` c/acre when NAV immediately falls `-450,000` (540,000 resale - 900,000 capital - 90,000 payable); revenue arrives later and only in part in the first year.
- **Exact fix:** report `navDeltaCents = resale + decommission - capital` and a separate `firstYearProjectedRevenueCents`.

## SR-07 - Payback cannot complete in one season

- **Evidence class:** source-verified arithmetic (not runtime).
- **Location:** `src/farmbench/engine/diversified-enterprises.ts:85-94,379-382`; benchmark horizon 365 days (`src/farmbench/engine/diversified-enterprises.ts:283`).
- **Why it matters:** 900,000 c/acre capital against ~119,000 c/acre annual revenue is a 7.5-year payback; a one-year run is a loss for the energy enterprise, so the lens's economic question cannot be answered positively within the benchmark.
- **Exact fix:** treat energy as a multi-year asset in the benchmark (terminal resale plus multi-year revenue), publish the one-year NAV result honestly, and do not claim profitability from energy in a single season.

## SR-08 - Mid-season conversion settles a full year

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/diversified-enterprises.ts:687-706` (records `installedDay`), `:855-906` (never reads it).
- **Why it matters:** converting on day 300 pays the same as day 1, an obvious timing exploit and an unrealistic contract.
- **Exact fix:** prorate the first settled year by days installed, or require a full year installed before settlement (return `enablingTool: 'advance_one_day'`).

## SR-09 - Silent fallback and naming drift

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/diversification.ts:67-74` (catch -> undefined), `src/farmbench/engine/diversified-enterprises.ts:830-837` (fallback per day), `src/farmbench/engine/calibrated-weather.ts:43-49` (`amesSolarAnchorGapMm`).
- **Why it matters:** settlement can silently use the clear-sky curve for missing days; the gap helper is named `Mm` for a solar MJ value.
- **Exact fix:** return and publish a fallback-day count and source; rename or alias the gap helper to `amesSolarAnchorGapMj`.

## SR-10 - Uncalibrated economics

- **Evidence class:** source-verified plus committed artifact.
- **Location:** `src/farmbench/engine/diversified-enterprises.ts:85-94,97-103` ("provisional" in the source comment).
- **Why it matters:** capital, revenue, capacity and PR are uncalibrated constants; the anchor is calibrated but the economics are not.
- **Exact fix:** derive the constants from the anchor and a cited PV cost/revenue basis, and record the derivation with a test (see [3-calibration.md](3-calibration.md)).

## SR-11 - Metered results are not published

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/diversified-enterprises.ts:981-1003` (stored) vs `src/farmbench/tools/registry/diversification.ts:478-507` (published status).
- **Why it matters:** the agent cannot reconcile revenue with the kWh and radiation that produced it.
- **Exact fix:** add `lastSettledKwhGenerated`, `lastSettledSolarMjTotal` and `lastSettledConditionFactor` to `energySiteStatus`.
