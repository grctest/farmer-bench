# Stage 7 - Feedback

## Contract

After a chore, readiness must update so the agent can confirm resolution
(prompt lens).

## What works (source-verified)

- `recordCareTask` (`src/farmbench/engine/care.ts:517-594`) stamps the matching
  `last*YearIndex`/`last*Day` fields, appends a bounded `recentTasks` record
  (max 20) and applies the health delta once per day. `careStatus` reads those
  same fields (`care.ts:402-452`), so the next `buildObservation` on the new
  state clears the reason and recomputes the due day
  (`observe.ts:3175-3226`).
- The state is immutable, so the dispatcher commits a new state object and the
  identity-keyed observation cache cannot serve the pre-chore view
  (`observe.ts#cachedObservation:741-760`).
- A same-day repeat is still recorded but grants no extra health
  (`care.ts:535-538,589`), which prevents a single chore from erasing multi-day
  debt.

## What is broken or missing

- **R-07 (Medium): the duplicate-claim guard runs after payment.** The
  `husbandry_task` handler calls `payCost` (supply cost, then crew wage) before
  `recordCareTask` (`tools/registry/animal-care.ts:566-583`), and
  `recordCareTask` silently returns the state unchanged when
  `careTaskClaimedThisTick` is true (`care.ts:534`). A second call for the same
  task and herd in the same phase (another round, or different optional
  arguments such as `instructionText`) charges cash and wages again but records
  nothing. No `ALREADY_DONE` code is returned.
- The feedback is not explicit: the tool result does not publish the new due
  state or a "reason cleared" flag; the agent must re-read the observation.

## Evidence

| Claim | Source |
| --- | --- |
| Ledger stamps drive status | `care.ts:402-452,517-594` |
| New identity invalidates cache | `observe.ts:741-760` |
| Pay before claim guard | `animal-care.ts:566-583`; `care.ts:534` |
| Same-day health cap | `care.ts:535-538,589` |

Live feedback round-trip: **not re-probed**.
