# Stage 3 — Ration discipline (component completeness and switch loss)

**Claim under test:** `evaluateRation` and `rationSwitchPenalty` enforce component completeness and switch loss across the documented transition days.

## Evidence matrix

| Claim | Current source symbol | Evidence class | Gate(s) |
|---|---|---|---|
| Feedlot complete ration = cattle-grain + hay; silage substitute; all shipped SKUs | `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS:68-72`, `RATION_PRODUCTS:15-28` | source-verified | Reachable, Effective |
| `evaluateRation` scores completeness, returns `outputMultiplier` 1 / 0.85 / 0.6 / 0.5 and missing components | `livestock-ration.ts#evaluateRation:195-279` (forbidden `:222-239`) | source-verified | Executed, Effective |
| Completeness is applied to Night gain via `herdDiscipline` | `src/farmbench/engine/livestock-husbandry.ts:280-315` (`rationOutput` into `gainMultiplier`) | source-verified | Effective |
| Incomplete ration is refused at the feed handler unless caller opts into the haircut | `src/farmbench/tools/livestock/registry-livestock.ts:655-675` (`RATION_INCOMPLETE` + `allowIncompleteRation`) | source-verified | Observable, recoverable |
| `rationSwitchPenalty`: 7-day window from persisted change stamp, 0.6 health/day | `livestock-ration.ts#RATION_TRANSITION_DAYS = 7` (`:438`), `#rationSwitchPenalty:444-456`; `livestock-husbandry.ts:355-370` | source-verified | Effective |
| The persisted change stamp is written **only when `abrupt === true`**, and `abrupt = rationChanged && transitionDays < 7` | `registry-livestock.ts:689-696` (`transitionDays`, `abrupt`), `:983-988` (stamp) | source-verified | Executed (FL-02) |
| Observation card reports switch penalty from the same persisted stamp | `src/farmbench/engine/observe-alerts.ts:4080-4114` | source-verified | Observable |
| Cattle phase is a Night, age-derived discipline; feed handler only declares phase | `livestock-husbandry.ts:334-354`; `registry-livestock.ts:829-841` | source-verified | Effective (FL-01) |

## Complete end-to-end trace

- **Public tool / exact schema:** `manage_livestock action=feed` with `components` (ration SKU ids), `rationId`, `inventoryLotId`, `quantityKg`, `phase`, `transitionDays`/`transition_days`, `bunkCmPerHead`, `moldRisk`, `allowIncompleteRation`, `allowHazard`. `manage_livestock action=reserves`/`growth_curve` and `get_observation` expose the ration card. Registration: `src/farmbench/tools/livestock/livestock.ts:88-102` (one entry, phase M/A/E, `available: state.livestock.length > 0`, `prerequisite: 'livestock'`).
- **Registration & availability predicate:** as stage 2; no shadow/placeholder registration for these actions; provider schema admits the feed arguments via `fallbackArgKeysFor`.
- **Handler:** feed branch `registry-livestock.ts#manageLivestock/feed` (`:600-1054`). Computes `rationChanged` from prior `feedLot.components`/`rationId` (`:677-688`), reads caller `transitionDays` (`:689-693`), sets `abrupt = rationChanged && transitionDays < 7` (`:696`), runs `assessFeedHazard` with `abruptSwitch: abrupt` (`:720-725`), and writes `lastRationChangeYearIndex`/`lastRationChangeDay` **only if abrupt** (`:983-988`). Declared `phase` is written to `feedLot.phase` (`:797-802,979`) but — by design — not discounted in the feed handler; the Night pass discounts it.
- **Engine mutation:** `feedLot` seam (components, phase, bunk, quality, lastRationChange), `feedReserveKg`/`feedReserveValueCents`, `healthPct -= healthPenalty`, inventory lot debits, optional copper poisoning stamps; all in `registry-livestock.ts:940-997`.
- **Scheduler / Night caller:** `herdDiscipline` (`livestock-husbandry.ts:240-371`) called from `advanceHerdForTick` (`livestock-tick.ts:855`). It calls `evaluateRation(species, components, daysSinceBirth)` (`:281-285`), multiplies `gainMultiplier` by the completeness output factor (`:292-293`), applies the cattle-phase factor (`:337-354`), and calls `rationSwitchPenalty` with `lastChangeOrdinal` derived from the persisted stamps (`:355-370`) to add a health penalty. The observation card (`observe-alerts.ts:4080-4114`) reuses the same helper/stamps.
- **Persisted state & invariants:** `feedLot.components`, `feedLot.phase`, `feedLot.lastRationChangeYearIndex`/`Day`, `rationOutputDebitPct`, `bunkCmPerHead`; night invariant gate validates livestock seams.
- **Observation / alert:** `RATION_INCOMPLETE` refusal names `manage_livestock action=feed` + `allowIncompleteRation` (`registry-livestock.ts:659-673`); night notices `incomplete feedlot ration ... growth checked` (`livestock-husbandry.ts:311-313`) and `abrupt ration switch still settling: acidosis watch` (`:369`); observation card publishes `components`, `phase`, `daysLeft`, `healthPenaltyPerDay` (`observe-alerts.ts:4121-4124`).
- **Ledger / NAV settlement:** incomplete/forbidden feed cuts Night gain (and thus future sale weight); abrupt switch adds health penalty (hazard `valueFactor 0.85` at feed time, `:409-416`); feed value debited to `feed` / credited to `inventory` at Night. No caller price enters.
- **Exact source symbol (owners):** `src/farmbench/engine/livestock-ration.ts#evaluateRation, rationSwitchPenalty, RATION_TRANSITION_DAYS`; `src/farmbench/tools/livestock/registry-livestock.ts:689-696,983-988`; `src/farmbench/engine/livestock-husbandry.ts:280-370`.

## Gate verdict

| Gate | Verdict |
|---|---|
| Exposed | Pass — one `manage_livestock` entry, schema admits all feed arguments including both alias spellings |
| Reachable | Pass — feed SKUs in catalog, opt-in haircut path disclosed |
| Executed | Pass — handler → seam → Night discipline |
| Effective | **Partial** — completeness bites; switch loss is caller-suppressible (FL-02); phase discipline misfit for feedlot (FL-01) |
| Observable and recoverable | Pass — refusal codes, enabling tools, night notices, observation card |
| Settled and durable | Pass — stamps persisted and re-read consistently by Night and observation |
| Repeatable and economical | Technical support Pass with FL-01/FL-02 distortion; economic viability not re-probed |

## Findings touching this stage

- **FL-02 (Medium, still open):** caller `transitionDays >= 7` prevents the `lastRationChange` stamp; `rationSwitchPenalty` then sees `null` and reports no loss for an instant ration swap. The documented 7-day switch loss is not enforced.
- **FL-01 (Medium, still open):** the Night cattle-phase factor (part of ration discipline) is derived from `cattlePhaseForAgeDays(daysSinceBirth)` (cow-calf 90/365-day cut-offs), not from a feedlot finishing curve.
