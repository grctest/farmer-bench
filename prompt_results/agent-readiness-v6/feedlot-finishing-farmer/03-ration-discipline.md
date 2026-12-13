# Stage 3 - Ration discipline

`evaluateRation` must enforce the feedlot card and `rationSwitchPenalty` must charge an abrupt ration change across the documented transition window, with both effects reaching real gain/health rather than only a notice.

## Trace

- **Exposed.** `manage_livestock action=feed` accepts `lotId`, `quantityKg`, optional `components`, `phase`, `transitionDays`, `bunkCmPerHead`, `rationPolicy` and `allowIncompleteRation`.
- **Reachable.** The handler resolves the lot, rejects quarantined lots (`FEED_HOLD`), requires positive kilograms within the lot, and validates declared components against catalog feed SKUs or backed ration products.
- **Executed.** `evaluateRation('feedlot', components, daysSinceBirth)` requires `cattle-grain` and `hay` (substitute `silage`); an incomplete card is refused unless the caller opts into the output haircut (or the policy is non-strict and the card is not persisted/forbidden). The fill stamps `feedLot.components`, `feedLot.phase`, `bunkCmPerHead`, and, only when the change is abrupt (`transitionDays < 7`), `lastRationChangeYearIndex/Day`.
- **Effective.** On Night, `herdDiscipline` multiplies gain by `completeness.outputMultiplier`; missing lines cut yield to 0.85 (substitute-only) or 0.6; a forbidden component forces 0.5. `rationSwitchPenalty` adds 0.6 health penalty/day for 7 days after an abrupt change. The cattle phase check compares the declared `feedLot.phase` with `cattlePhaseForAgeDays(daysSinceBirth)` and applies 0.8/0.6 gain factors on a miss.
- **Observable.** The feed response publishes `rationComplete`, `rationCompleteness`, `missingComponents`, `outputMultiplier`, `feedPhase`, `expectedFeedPhase`, `phaseGainFactor`, `feedHazardCode` and `bunkAdequate`; Night notices name the missing line and the acidosis watch.
- **Settled.** The reserve and its value are debited from inventory lots and credited to the herd; the ledger is unchanged on a normal feed.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Scheduler/Night | Persisted state | Observation | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `manage_livestock` feed | `feedLivestock` | inventory debit | - | `feedLot` | `outputMultiplier` | [[src/farmbench/tools/livestock/registry-livestock.ts]] | source-verified |
| Completeness | feed | `evaluateRation` | gain multiplier | `herdDiscipline` | `feedLot.components` | `missingComponents` | [[src/farmbench/engine/livestock-ration.ts#evaluateRation]] | source-verified |
| Switch loss | feed | `rationSwitchPenalty` | health penalty | `herdDiscipline` | `lastRationChange*` | acidosis notice | [[src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty]] | source-verified |
| Phase | feed | `cattlePhaseGainFactor` | gain multiplier | `herdDiscipline` | `feedLot.phase` | `expectedFeedPhase` | [[src/farmbench/engine/livestock-ration.ts#cattlePhaseForAgeDays]] | source-verified |

## Findings in this stage

- **FL-01 (Medium):** the cattle phase clock is age-from-birth; a feeder placed at day 180 is expected to be `grower` until day 365, so a correct finishing ration declared `finisher` is discounted 0.8x for the whole finishing window.
- **FL-02 (Medium):** `transitionDays` is a caller declaration with no persisted per-day transition evidence; declaring 7 days suppresses the acidosis stamp entirely.

## Result

**Partially functional.** Completeness and switch penalties are real and reach gain/health, but the phase clock mismatches the bought-in finishing contract and the switch penalty is caller-suppressible. Not runtime-probed.
