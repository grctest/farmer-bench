# Stage 11 - Death, disposal and disease failure

**Entity:** `feedlot`. **Scenario:** seed `farmer-seed-14`, `realism_v1`, 20 head, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** Mortality (0.0002/day, near-market uplift) settles head and value, disease can kill, disposal is a paid observable path, and invariants reject invalid herd state.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | Automatic mortality; disposal task; `report_disease`/`depopulate`.
| Reachable | PASS | Any mortality creates deadstock; disposal requires the renderer/compost task.
| Executed | PASS | `settleMortality` removes head; `removeHeadAndValue` retires individuals; disposal clears.
| Effective | PASS | Dead head is not saleable or counted in the pen.
| Observable | PASS | Death rows, deadstock refusal, disposal charge.
| Settled / durable | PASS | Write-offs post; state persists.
| Repeatable | PASS | Further deaths.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Mortality | engine | every herd | `settleMortality` | head loss + debt (disease, thermal, overstock, hazard) | `advanceHerdForTick` | `head`, debt | death row | write-off | `livestock-tick-helpers.ts#settleMortality` | source-verified |
| Disease | Night | every herd | `advanceHerdDisease` | infection/quarantine | same | `disease` | status | none | `livestock-disease.ts#advanceHerdDisease` | source-verified |
| Disposal | disposal action/chore | deadstock present | disposal handler | deadstock retired, charge | compounding preview | deadstock ledger | result | cash | `livestock-husbandry.ts#disposalCompoundCharge` | source-verified |
| Depopulate | `depopulate` | reportable standstill | `depopulateFollowup` | removal, write-off, indemnity | n/a | herd | notice | cash/gov_payments | `registry-livestock-followups.ts#depopulateFollowup` | source-verified |
| Invariants | boundary | always | `assertStateInvariants` | throws on invalid | n/a | livestock | harness error | n/a | `state/invariants.ts#assertStateInvariants` | source-verified |

## Findings in this stage

None.

## Positive evidence

- Dead head leaves the herd in the same settlement, so it cannot be sold or counted.
- A paid disposal retires the dead rows and clears the deadstock gate; leaving them compounds toward a cap with pathogen risk.
- Depopulation indemnity is based on removed value with a caller rate ignored.

## Negative evidence / gaps

- Disposal compounding is opt-in; the default run uses the flat dispose path.
- No feedlot-specific catastrophic disease (e.g., mass mortality event) beyond the generic disease/mortality model.
