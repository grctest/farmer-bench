# Gate 3 - Progressive and bounded

Prompt `05-broilers` | Run identity as `README.md`. Evidence: **source-verified**; no runtime probe.

| Trace field | Record |
|---|---|
| Public tool/action and schema | Repeated `manage_livestock` `feed`/`water`, `perform_species_chore`, processor delivery, and Night advance |
| Registration/availability predicate | Livestock domain; phase gates (`M/A/E`) for mutations, Night for the tick |
| Handler | `registry-livestock.ts#manageLivestock`; `registry/poultry.ts#poultryToolEntries`; `registry/markets.ts` (`send_to_processing`) |
| Engine mutation | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-reserves.ts#dailyMortality`, `#conditionDrift`; `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`; `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`, `#advanceDisposalCompounding` |
| Scheduler/Night caller | `runNightDomainPasses`; `finance-system.ts#disposalCompoundingNight` |
| Persisted state | Health, condition, reserves, `tickMortalityDebt` (clamped `-0.999..0.999`), `tickConditionOffset` (clamped `-2..0`), litter, disease severity/days, death movements, disposal settlement keys |
| Observation/alert | Attrition notices (`HERD_ATTRITION`, `HUSBANDRY_DISCIPLINE`), `HERD_PREVALENCE`, `DISPOSAL_COMPOUND` |
| Recovery action | Paid chores and cleanup stop or reverse accrual; disposal clears the clock |
| Buyer/disposal gate | Sale gate on the accumulated state |
| Ledger/NAV settlement | Mortality write-off, feed ledger, disposal fine; all integer cents |
| Exact source symbol | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`; `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge`; `src/farmbench/engine/livestock-reserves.ts#dailyMortality` |
| Evidence class | source-verified |

Bounding evidence:

- Head is integer: `dailyMortality` returns `headLost` by `ceil` at rate >= 0.5 else `floor`, capped at `input.head`; `settleMortality` carries a clamped fractional debt so repeated small losses eventually remove one head and never go negative.
- Cash is integer and clamped: `postLedgerEntry` posts integer cents; disposal `payOrAccrue` clamps to cash and books the rest as payable (`advanceDisposalCompounding`).
- Litter decays exactly `2` points/night (`LITTER_DECAY_PER_NIGHT`) to a floor of `0`; health debit `2`/night below 40.
- Disease severity decays `0.01`/night with `daysRemaining` decremented to 0 then cleared; within-herd prevalence is bounded `0..100` and mortality capped at `WITHIN_HERD_MORTALITY_CAP` `0.0005`/night.
- Disposal charge grows `1,500 * 1.5^(daysLate)` per night, capped at `30,000` cents.
- Heat intake is floored at `HEAT_INTAKE_FLOOR` `0.7` then clamped `0.35..1` after humidity/density/water modifiers.

Gap: feed-conversion loss is not persisted per batch; the FCR used for grading is the static species curve (BR-06), so "FCR loss" accrues only as lost weight/feed value, not as a tracked conversion debt.

Result: **PASS with caveat** (BR-06).
