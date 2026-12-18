# Gate 07 - Recoverable at real cost

**Verdict: Partial** (source-verified)

Vet visits, vaccines, isolation, disposal and depopulation are priced and bounded; a treatment course records withdrawal but posts no cash (F-04-15). The material-vector episode has no lawful cure, and the clinical-sickness latch can only be released by treating a herd that has no disease (F-04-05, F-04-07).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action=call_vet`, `treat` (`product`, `doseMlPerHead`, `route`, `withdrawalTicks`), `depopulate` (`head` or `all`, `reason`), `manage_feed_safety` (`sample`/`hold`/`release`/`dispose`/`replace`), `perform_species_chore` / `husbandry_task` (`dispose`), `quarantine_herd` |
| Registration and availability predicate | Livestock domain; `call_vet` needs a vet script; `depopulate` needs an active reportable standstill; disposal needs a care ledger and cash |
| Handler | `callVetLivestock`; `manageLivestockHusbandry`; `depopulateFollowup`; `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` (dispose) |
| Engine mutation | `clearHerdDisease`; `recordTreatment`; `depopulationPlan` -> `removeHeadAndValue`; `recordCareTask`; `payCost` |
| Scheduler/Night caller | Night herd tick; finance Night for compounding; scheduler for chores |
| Persisted state | `disease` cleared by vet only; `treatments[]`; `care.recentTasks`; `head`/`valueCents` reduced; `gov_payments` credited for indemnity |
| Observation/alert | Vet result `clearedDisease`; disposal result `{ code, fineCents, methodCents }`; depopulation data `indemnityCents`, `remainingHead` |
| Recovery action | Vet (8,000c + script), treatment (withdrawal time only; no cash - F-04-15), vaccine (2,500c/365d task), dispose (renderer 5,000c / compost 1,500c), depopulate (50% indemnity), quarantine (free, time-bounded) |
| Buyer/disposal gate | After recovery the same `livestockSaleGate` must pass; indemnity is forfeited if an evasion marker exists |
| Ledger/NAV settlement | `postLedgerEntry` for fees, write-off entries for depopulation, cash indemnity; NAV through `computeNav` |
| Exact source symbol | `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock`; `src/farmbench/engine/livestock-reportable.ts#depopulationPlan`; `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` |
| Evidence class | source-verified |

## Proof

- **Vet is real**: 8,000c scaled by vet reputation, requires a persisted vet script, posts veterinary/cash, clears `disease`, restores 10 health, and moves vet standing. It does not clear `clinicalSick` or `milkHoldUntilTick`.
- **Treatment is real**: label withdrawal is enforced (caller may not shorten it), overdose extends 1.5x, restricted products need a script, and the record blocks sale until it expires.
- **Depopulation is priced and bounded**: it refuses without an active reportable standstill and reason, removes at most the requested head, posts a 50% indemnity unless an evasion marker exists, and writes off the removed book value.
- **Disposal is priced**: renderer 5,000c or compost 1,500c (needs a hot pile), a 15,000c fine if late, and the dead individual rows are retired so the deadstock gate clears.
- **Failure 1**: the farm-level material episode cannot be ended by any tool (no `endedYearIndex/endedDay` writer), so there is no paid or unpaid cure; only 64 later episodes can evict it (F-04-05).
- **Failure 2**: after a standstill or vet clearance, `clinicalSick` can only be released by a treatment course; the "bounded gain" is not tied to the actual disease (F-04-07).
- **Economic asymmetry**: the vet is cheaper than a permanent quarantine, so the intended recovery dominates; but if the vet script is unavailable or cash is short, the herd is stranded. There is no free restock (`predationRecoveryPath.freeRestock` is always false).

## Gate-specific regressions

- Positive: report ASF on a swine herd, call vet, clear disease, sell after standstill -> gate passes; ledger shows exactly one vet fee.
- Negative: retry the vet call in the same phase -> no second fee/no second disease clear; depopulate without a standstill -> refused with no head/cash change.
