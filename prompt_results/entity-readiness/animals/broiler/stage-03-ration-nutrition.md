# Stage 3 - Ration and nutrition: good and bad

**Entity:** `broiler`. **Scenario:** seed `farmer-seed-12`, `realism_v1`, 300 chicks, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** The shipped engine uses `BROILER_PHASES` at 21/42 days, scores the current phase as the only required SKU, applies the 7-day switch penalty, and consumes heat intake; the stale planning prose is not a second grader. One Low drift remains (B-F06).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `feed` schema with `components`, `transitionDays`, `bunkCmPerHead`, `moldRisk`. |
| Reachable | PASS | Direct chore; inventory and starter reserve. |
| Executed | PASS | `feedLivestock` debits lots, credits reserve, records `feedLot.components` and last change.
| Effective | PASS | `evaluateRation('broiler', components, ageDays)` requires only `broiler-${broilerPhaseForAge(age)}`; wrong phase costs 0.6 gain and a notice; switch penalty costs health; heat intake cuts yield.
| Observable | PASS | Notices name missing/forbidden/phase-missed lines; herd status publishes reserve.
| Settled / durable | PASS | Reserve kg/value persists; consumed feed posts once.
| Repeatable | PASS | Daily.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Phase window | engine | every broiler | `broilerPhaseForAge` | starter <= 21, grower <= 42, finisher after | `herdDiscipline` | n/a | phase readout | n/a | `livestock-ration.ts#BROILER_PHASES` | source-verified |
| Completeness | Night | herd discipline | `evaluateRation` | output multiplier; wrong phase 0.6 | `advanceHerdForTick` | health/gain | notices | none | `livestock-ration.ts#evaluateRation` | source-verified |
| Switch | Night | herd discipline | `rationSwitchPenalty` | health penalty per day | same | `feedLot.lastRationChange*` | acidosis notice | none | `livestock-ration.ts#rationSwitchPenalty` | source-verified |
| Heat intake | Night | every broiler | `heatIntakeFactor` via `herdDiscipline` | yield multiplier | same | none | thermal | none | `livestock-ration.ts#heatIntakeFactor` | source-verified |
| Water | `manage_water` | livestock owned | water handler | fills reserve to need | n/a | `waterReserveL` | sizing code | cost | `registry-livestock.ts` water handler | source-verified |

## Findings in this stage

- **B-F06 (Low)** - `SPECIES_RATIONS.broiler.required` lists all three phase SKUs, while `evaluateRation` replaces it with the single current-phase SKU only when `ageDays` is supplied. Any caller that omits age (the processing grade helper calls `evaluateRation` without age for other species, and future callers may do the same for broilers) scores a phase-correct bin as incomplete. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#b-f06).

## Positive evidence

- The 21/42-day cut-offs are authoritative in source; the source comment explicitly says 0-14/14-28/28-63 planning prose is stale. No second grader was found in the read set.
- A wrong-phase bin costs 0.6 gain even if the bin is otherwise complete, and a correct bin is never docked for the two absent phase SKUs.
- `BROILER_PHASES` is consumed by the phase readout, completeness and husbandry discipline - one constant, three consumers.

## Negative evidence / gaps

- `SPECIES_RATIONS.broiler.required` is not the operative requirement for aged calls, which is a trap for any age-less consumer (B-F06).
