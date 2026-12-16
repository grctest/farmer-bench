# Findings and fixes - large crew / multi-foreman farmer

Prior-audit notes are historical leads; each item was re-checked against current source.

## CRE-01 - Crew economics unproven (High)

- **Evidence class:** committed-artifact (absence), historical lead confirmed.
- **Where:** no fixed-seed crew margin; `docs/reference/scripted-year-baseline.json` is mixed and unprofitable on seeds 1-3. No committed attempt shows added output covering wages, onboarding ramp, comp and training.
- **Fix:** add a crew-heavy lifecycle driver with paired evidence and a `provisional-interim` band; report labour cost per settled work order.
- **Positive regression:** 365-day crew run completes, invariants hold, payroll reconciles to cash/NAV.
- **Negative regression:** no-op golden hash unchanged; band raises on a non-finite opening NAV.

## CRE-02 - A foreman can delegate to any hand (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/delegation.ts#delegateWorkOrder` (823-866) checks `canSupervise(managerId)` but never compares `managerFor(state, workerId)` with `managerId`. By contrast the haul-review branch of `verifyTask` does enforce `managerFor(...) === reviewerId` (`delegation.ts:293-298`).
- **Why:** the org chart is supposed to route authority; a foreman can pull any hand off any other foreman's team, bypassing span and team ownership.
- **Fix:** after resolving the worker, require `managerId === ORG_OWNER_ID || managerFor(state, workerId) === managerId`, returning `NOT_TASK_MANAGER`.
- **Positive regression:** foreman A cannot delegate to a hand reporting to foreman B; the owner still can.
- **Negative regression:** foreman A delegates to a direct report and the order is queued with the hand preferred.

## CRE-03 - `verify_task` coerces outcomes and defaults the reviewer (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/delegation.ts:81` `const outcome = stringArg(input,'outcome') === 'bad' ? 'bad' : 'ok';` and `:93` `const reviewerId = explicitReviewer ?? managerReviewer ?? ORG_OWNER_ID;`.
- **Why:** a misspelled or hostile outcome ("fail", "reject", "Bad") silently becomes `ok`, marking bad work as passed; an omitted reviewer is silently attributed to the task's manager or the owner, so review evidence can name a reviewer who never decided.
- **Fix:** validate `outcome` against the closed `'ok' | 'bad'` set and return `VALIDATION_ERROR` otherwise; require an explicit `reviewerId` (or return the resolved default in the result with a `reviewerDefaulted: true` marker).
- **Positive regression:** `outcome: 'fail'` is rejected; `outcome: 'bad'` on a critical task withholds pay.
- **Negative regression:** `outcome: 'ok'` with an explicit foreman reviewer records that reviewer and passes.

## Not confirmed / not re-reported

- CRE-02 recovery hint (rest_worker), CRE-03 span publication, CRE-04 compliance markers and CRE-05 withholding disclosure are resolved and not re-reported.
- `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` (0.9) and `MAX_SPEND_AUTHORITY_CENTS` (10,000,000) exist at their current owners.
