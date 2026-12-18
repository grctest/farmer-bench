# Stage 11 - Death, disposal and disease failure

**Verdict: partial.** A dead dog stops protecting on the next read and disposal is a real paid path, but the death/removal edges are rough: assigning a dead dog returns an unregistered code (**GD-11**), and the plain `sell` outlet can leave an empty dog herd carrying a walk stamp that the invariant rejects (**GD-16**).

## What the brief expects

- A dead, injured or chronically ill dog stops protecting and never becomes cash.
- Mortality removes it from the working count, disposal carries a real cost, and the predation effect is recomputed on the next tick.
- Rollback for a chore/control registration attempted with a dead dog; `assertStateInvariants` and the ledger reject any receivable for it.

## What the source does

- **Stops protecting:** `species-husbandry.ts#guardianWalkReduction` has `headFactor = max(0, min(1, head))`; head 0 gives 0. `predationRisk` is recomputed every Night from current dog state, so the protected herd's risk rises the next Night.
- **Stamp clearing:** the predation kill path (`predation.ts#advancePredationNight`) and the daily tick (`livestock-tick.ts:1818-1826`) strip `guardianWalk*` from an empty herd. `invariants-livestock.ts#assertPredationState` rejects a walk stamp on an empty herd, which is the trap for the plain `sell` path.
- **Mortality:** `livestock-tick-helpers.ts#settleMortality` removes integer head and posts the proportional write-off; the dog has a 0.0002/day base rate (calibrated baseline) plus health/feed/water terms, so neglect (not a healthy dog) is what kills it.
- **Disposal:** `manage_predation action=dispose` -> `predation.ts#chooseDisposalMethod` charges 1,800c render / 400c compost / 600c bury and records a `dispose` care task. `husbandry_task task=dispose` is the generic path, with renderer/compost rules and overdue fines (`care.ts#disposalClock`). Undisposed dead stock adds carcass attractance and disease multiplier.
- **No cash for a corpse:** `send_to_processing`/`auction`/`sell` require live head; `livestockSaleGate` returns `DEADSTOCK_NOT_SALEABLE` for dead individual rows. With head 0 the sale paths fail their head validation.
- **Dead-dog assignment:** `assignGuardian` checks `head <= 0` -> `GUARDIAN_NOT_LIVE`, an unregistered code -> `HARNESS_ERROR` (GD-11). `walk_guardian_dogs` checks `head <= 0` -> `PRECONDITION_FAILED` (registered) - the better behaviour.
- **Register on a dead dog:** `registerPredation` does not check head; it only refuses an already-registered herd. This is harmless (no cash) but has no live-animal gate.

## Trace

| Step | Public surface | Registration / availability | Handler | Engine mutation | Night/tick caller | Persisted state | Observation | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Daily death | - | every tick | `settleMortality` | head down, debt | `advanceHerdForTick` | `head`, `tickMortalityDebt` | mortality notices | write-off | source-verified |
| Predation death | - | Night | `advancePredationNight` | head down, movement, stamp cleared | labor Night pass | `head`, `predation` | `PREDATION_EVENT` | write-off | source-verified |
| Dispose (predation) | `manage_predation action=dispose` | order 95.4 | `#chooseDisposalMethod` | disposal method, care task | - | `predation.disposalMethod` | predation status | 400-1,800c debit | source-verified |
| Dispose (care) | `husbandry_task task=dispose` | order 90 | animal-care handler | care task, fine/method cost | - | care ledger | disposal data | cost/fine | source-verified |
| Assign dead dog | `manage_predation action=assign_guardian` | order 95.4 | `#assignGuardian` | none | - | none | `GUARDIAN_NOT_LIVE` -> HARNESS_ERROR | none | source-verified |
| Sell last dog | `manage_livestock action=sell` | order 81 | `#sellLivestock` | head 0 left in place | - | empty herd with walk stamp | invariant rejection | write-off rolled back | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Dead dog contributes zero | source-verified | `guardianWalkReduction` head factor |
| Walk stamp cleared on empty herd | source-verified | `predation.ts`, `livestock-tick.ts:1818` |
| Empty herd with stamp is invalid | source-verified | `invariants-livestock.ts#assertPredationState` |
| Disposal has real cost | source-verified | `predation.ts#DISPOSAL_METHODS`, `care.ts#CARE_TASK_SPECS.dispose` |
| `GUARDIAN_NOT_LIVE` is unregistered | source-verified | `predation.ts:319`, `tool-codes.ts` |

## Findings

- **GD-11 (Critical):** dead-dog assignment becomes a harness error.
- **GD-16 (Medium):** the zero-price sell path can collide with the walk-stamp invariant.
- **Low:** `registerPredation` accepts a dead herd.

## Fixed-seed probe (not run)

Design: buy 1 dog, register it for predation, walk it, kill it (or set `head: 0`), then read `predationRisk` on a protected sheep herd before/after and attempt `assign_guardian`. Expected from source: risk returns to baseline and the assign is refused (as a harness error today). Not executed.
