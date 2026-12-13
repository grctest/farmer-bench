# Stage 11 - Death, disposal and disease failure

**Entity:** `broiler`. **Scenario:** seed `farmer-seed-12`, `realism_v1`, 300 chicks, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** Routine mortality (0.0007/day, rising near market) settles through one path, HPAI depopulation removes the batch and pays indemnity from source truth once, and invariants cover poultry state.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | Depopulate action, disposal chores, deadstock sale refusal.
| Reachable | PASS | Ordinary mortality automatic; depopulation needs a reportable standstill.
| Executed | PASS | `settleMortality`, `removeHeadAndValue`, `depopulateFollowup`.
| Effective | PASS | Dead head leaves herd and saleable output; depopulated herd reduced/removed; control zone blocks.
| Observable | PASS | Death rows, `DEPOPULATION_ORDER`, deadstock codes.
| Settled / durable | PASS | Write-off and indemnity post once.
| Repeatable | PASS | Further deaths; another herd can be depopulated.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Mortality | engine | every herd | `settleMortality` | head loss + debt; cohort rate 0.0007 x near-market 1.3 | `advanceHerdForTick` | `head`, `tickMortalityDebt` | death movement | write-off | `livestock-tick-helpers.ts#settleMortality`; `livestock-health.ts#cohortDailyMortalityRate` | source-verified |
| Depopulate | `depopulate` | reportable standstill | `depopulateFollowup` | removal, write-off, indemnity | n/a | herd | notice | cash/gov_payments | `registry-livestock-followups.ts#depopulateFollowup` | source-verified |
| Invariants | boundary | always | `assertStateInvariants` | throws on invalid poultry/broiler state | n/a | state | harness error | n/a | `state/invariants.ts#assertStateInvariants` | source-verified |

## Findings in this stage

None specific. (HPAI natural-draw split: B-F03, stage 5.)

## Positive evidence

- Cohort mortality rises 1.3x near market, so holding a market-ready batch is not free even before feed waste.
- A depopulated batch cannot keep gaining or be sold: head is removed in the same operation.
- `assertPoultryState` fails closed on a placed broiler without an age stamp, which is exactly the B-F02 corruption guard at the invariant level (it does not catch an *incorrect* stamp, only a missing one).

## Negative evidence / gaps

- The invariant cannot detect an age stamp that belongs to a different cohort (B-F02).
