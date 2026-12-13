# Stage 3 - Ration and nutrition: good and bad

**Entity:** `feedlot`. **Scenario:** seed `farmer-seed-14`, `realism_v1`, 20 head, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** The engine requires cattle-grain plus hay, scores silage as a substitute, consumes 10 kg feed and 40 L water per head per day, applies the switch penalty and a phase discipline check. One Low dead-local drift remains (FF-F08).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `feed` with components/phase/bunk; `manage_water`; `minerals`. |
| Reachable | PASS | Direct chore; starter reserve; water system. |
| Executed | PASS | Feed handler persists components/reserve and the declared phase. |
| Effective | PASS | Ration completeness drives gain; wrong phase 0.8/0.6; switch penalty health; heat cuts intake; sorting waste reduces credited kg. |
| Observable | PASS | Notices for incomplete/substitute-only/phase-missed/acidosis; bunk space assessment. |
| Settled / durable | PASS | Reserve kg/value, `feedLot` seam persist. |
| Repeatable | PASS | Daily. |

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Ration | engine | read | `SPECIES_RATIONS.feedlot` | required cattle-grain + hay; substitute silage | `herdDiscipline` | n/a | guide | n/a | `livestock-ration.ts#SPECIES_RATIONS` | source-verified |
| Feed | `manage_livestock action=feed` | livestock owned | feed handler | lot debit, reserve credit, `feedLot.components/phase` | n/a | reserve, feedLot | notices | feed/inventory | `registry-livestock.ts` feed handler | source-verified |
| Score | Night | herd discipline | `evaluateRation` + `cattlePhaseGainFactor` | output multiplier; phase gap 0.8/0.6 | `advanceHerdForTick` | health/gain | notices | none | `livestock-ration.ts#evaluateRation`; `#cattlePhaseGainFactor` | source-verified |
| Switch | Night | herd discipline | `rationSwitchPenalty` | health penalty per day | same | last change | acidosis notice | none | `livestock-ration.ts#rationSwitchPenalty` | source-verified |
| Bunk | feed | feed handler | `assessBunkSpace` | intake limit | same | `bunkCmPerHead` | bunk data | none | `livestock-ration.ts#assessBunkSpace` | source-verified |
| Water | `manage_water` | livestock owned | water handler | 40 L/head/day reserve | n/a | `waterReserveL` | sizing | cost | `registry-livestock.ts` water handler | source-verified |

## Findings in this stage

- **FF-F08 (Low)** - in the feed handler, `const phaseGainFactor = isCattle ? cattlePhaseGainFactor(...) : 1;` is computed and then never used (`gainCreditedKg = creditedKg`). The Night authority applies the penalty, so behaviour is correct today, but the dead local invites a future caller to "fix" it by double-applying or to read it as if it were applied. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#ff-f08).

## Positive evidence

- Required grain + hay is the engine authority; a silage-only bin is substitute-only, a hay-only bin is incomplete, and a grain-only bin misses hay.
- Phase is a declaration only at feed time: the reserve is credited in full and the state-derived penalty is applied at Night, so a caller cannot buy its way out of a phase miss.
- High grain inclusion incurs sorting/treading waste on the credited kg.
- Water need is 40 L/head/day and scales in drought.

## Negative evidence / gaps

- The dead `phaseGainFactor` local (FF-F08).
- The phase bands themselves are the FF-F02 problem: even a correct "finisher" declaration is penalized because the expected phase is age-based.
