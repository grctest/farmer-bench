# Prompt 106 — The apiary-to-orchard pollination-grade farmer

Audit of `prompts/scenario-prompts/106-apiary-orchard-pollination-grade-farmer.md` against the current `src/farmbench` tree and `lat.md/` design docs. Re-derived from source on 2026-12-28.

## Fixed audit context (persona)

| Input | Recorded value |
|---|---|
| Seed | `apiary-orchard-audit-106` (fixed; not a shipped seed-1 claim) |
| Ruleset | `realism_v1` (the only published `RulesetId`) |
| Opening scenario | Default `createRun` opening via `buildStartingState`: $100,000 (`10_000_000`c) cash, no apiary colonies, no perennial block |
| Horizon | 365 days / 1460 ticks / `yearIndex` 0 (the scored one-year horizon) |
| Strategy walk | Establish an apple block, establish colonies, publish/accept a pollination contract on the block field, record bloom overlap, test a bloom spray, harvest/settle the fruit lot and apiary fee, check NAV |
| Runtime probe | Not performed (no operator authorization for a fixed-seed public-dispatcher probe) |

## Overall verdict

**Implemented and verified: the perennial orchard pollination loop now works end to end.**

- Technical support: **complete**. Perennial orchard blocks now publish pollination offers with bloom windows and `requiredHives`, accept contracts onto block fields, accrue bloom overlap in the apiary Night tick, consume the delivered pollination factor and bloom-spray bee-hazard grade ceiling at block harvest, and dock the apiary fee/standing/colony health on an uncoordinated bloom-spray breach. `CROP_POLLINATION` covers all five orchard profiles. The run horizon is config-derived (`runHorizonDays`) so a multi-year run reaches bearing instead of treating 365 days as the only horizon.
- Economic viability: the default 365-day run still cannot monetise apple, grape, peach or cherry by arithmetic because their bearing ages are 3–5 years; the multi-year horizon option and the one-year-bearing strawberry profile make the orchard strategy reachable without accelerating the published profiles. The 365-day scenario remains a disclosed horizon failure mode (`bearsWithinHorizon=false`), not a hidden defect.

## Bearing status of the orchard block (source-derived)

From `PERENNIAL_PROFILES` and `PERENNIAL_RUN_HORIZON_YEARS = ceil(365/365) = 1`:

| Crop | bearingAgeYears | Earliest bearing crop year | yearsToBearing at establishment (`age = 1`) | bearsWithinHorizon | Payback years (establishment / bearing-year gross) | Verdict |
|---|---:|---:|---:|---|---:|---|
| apple | 4 | 3 | 3 | false | 2 | cannot bear in 365 days |
| grape | 3 | 2 | 2 | false | 4 | cannot bear in 365 days |
| peach | 3 | 2 | 2 | false | 2 | cannot bear in 365 days |
| cherry | 5 | 4 | 4 | false | 3 | cannot bear in 365 days |
| strawberry | 1 (provisional) | 0 | 0 | true | 1 | in-horizon profile; pollination path implemented |

`harvestBlock` rejects any block whose `age = clock.yearIndex - establishedYearIndex + 1` is below `bearingAgeYears` with `NOT_BEARING`. In `yearIndex` 0 a block established in that year is always age 1, so the four standard orchard profiles cannot produce a fruit lot at all in the scored horizon.

## Stage verdicts

| Stage | Verdict | Core reason |
|---|---|---|
| 1. Contract | **Implemented and verified** | Block offers now carry a bloom window and `requiredHives` derived from `PERENNIAL_BLOOM_WINDOWS`; acceptance requires a pollination-sensitive stand or block |
| 2. Placement | **Implemented and verified** | `rentedHivesForField` now credits the population share and feeds the block harvest pollination factor through delivered contracts |
| 3. Bloom overlap | **Implemented and verified** | `CROP_POLLINATION` covers all five orchard profiles; block bloom windows accrue overlap and change the harvest grade/value; the apiary tick includes block bloom fields |
| 4. Spray breach | **Implemented and verified** | `contractBloomSpray` filters to insecticides and is priced on the spray day; the fee dock no longer depends on settlement-day flowering; fruit grade and block quality are capped; standing and colony health are docked once |
| 5. Settlement | **Implemented and verified** | The strategy is reachable via the run-config horizon / strawberry profile; block harvest and apiary fee settle once, and NAV counts both enterprises once |

## Findings

| ID | Severity | Status | Summary |
|---|---|---|---|
| F106-01 | Medium | **implemented** | run-config-derived horizon (`runHorizonDays`) replaces the hardcoded 365-day horizon in block status; 365-day runs still disclose `bearsWithinHorizon=false` |
| F106-02 | Medium | **implemented** | bloom-spray breach now caps the fruit grade (`US No. 2`) on the annual and block paths |
| F106-03 | Critical | **implemented** | block fields publish pollination offers and accept contracts; non-pollinated bindings are refused |
| F106-04 | Critical | **implemented** | block bloom overlap accrues and feeds the harvest pollination factor and bee-hazard grade ceiling |
| F106-05 | Medium | **implemented** | `CROP_POLLINATION` includes apple, grape, peach, cherry and strawberry |
| F106-06 | Low | **implemented** | `rentedHivesForField` multiplies by the `HIVE_POPULATION_REFERENCE` population share |
| F106-07 | High | **implemented** | fee dock no longer gated on settlement-day flowering; spray-day coordination and product class are honoured |
| F106-08 | Medium | **implemented** | contract settlement applies the standing hit and a once-keyed contract-colony health debit |

## Report contents

- [verification.md](verification.md) — method, source-anchor verification, caller and arithmetic checks
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios
- [stage-1-contract.md](stage-1-contract.md)
- [stage-2-placement.md](stage-2-placement.md)
- [stage-3-bloom-overlap.md](stage-3-bloom-overlap.md)
- [stage-4-spray-breach.md](stage-4-spray-breach.md)
- [stage-5-settlement.md](stage-5-settlement.md)

## Method and evidence classes

- Evidence classes used: **source-verified** for every claim in this report; **source-derived arithmetic** for the bearing/payback impossibility; no **runtime-probed** claims. **Committed-artifact** and **historical** evidence were not used to establish current status.
- Resolved items from the re-audit note (`rentedHivesForField`, `contractBloomSpray`, graded-lot NAV via `computeNav`) were re-checked in current source and are **not** re-reported as open.
- Docs consulted: all non-test Markdown directly under `lat.md/` (focus on `crops.md#Orchard and perennial husbandry`, `enterprise-economics.md#Apiary quality`, `weather.md#Daily weather`, `validity-evidence.md#Coverage and methodology`, `scoring.md`), plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish status.

