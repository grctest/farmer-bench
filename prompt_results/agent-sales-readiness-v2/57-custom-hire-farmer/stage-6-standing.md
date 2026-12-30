# Stage 6 — Standing and the dominance guard

Questions: `customWorkStandingHit` and `ancillaryDominanceGuard` — do they change
buyer/community standing in live state?

## What works (`runtime-probed`, seed 1)

- `customWorkStandingHit` (`src/farmbench/engine/ancillary-income.ts:165`):
  `0` for on-time completion, `min(25, 5 × daysLate)` for late completion, `30`
  for a job never completed. Live callers: `finance.ts:3228` and
  `custom-job-market.ts:719`.
- The negative hit is applied through `applyCustomWorkStandingHit`
  (`src/farmbench/engine/finance.ts:219`), which routes both legs: contractor
  counterparty reputation (`COUNTERPARTY.contractor`) and the named neighbour's
  community standing via `adjustNeighbourStanding`.
- Probe `RECORD_LATE_JOB` (`daysLate: 3` → hit 15): contractor reputation
  50 → 35 and `neighbour-hansen` standing 50 → 35. This is a real state mutation
  that persists into `state.reputation` / `state.neighbours`.
- Positive standing is live on the `accept_custom_job` path:
  `customJobStanding` (`custom-job-market.ts:174-204`) calls
  `postCustomWorkStanding(..., +1, ...)` for the neighbour and
  `recordCustomWorkSale(credited, 0, workOrderId)` for the contractor
  (`customWorkCompletionKey` idempotency). Probe: after accepting the tillage
  offer, contractor reputation 35 → 36 and `neighbour-orchard` standing
  50 → 51.
- `ancillaryDominanceGuard` (`ancillary-income.ts:183`) is live in
  `record_ancillary_income` (`finance.ts:3171`) and in
  `diversified-enterprises.ts:705` (agritourism). When the guard trips,
  `record_ancillary_income` emits an `ANCILLARY_DOMINANCE` notice once per
  phase/day; the probe shows three such notices
  (`NOTICE-ANCILLARY-DOMINANCE-0-1`, `-0-2`, etc.) with the published
  "high-severity" message.

## What is broken or missing for an agent

1. **No positive standing on the ancillary path.** On an on-time custom job
   settled through `record_ancillary_income` (`standingHit === 0`), `withStanding`
   returns the state unchanged (`finance.ts:3230-3240`). Neither contractor
   reputation nor neighbour standing moves. An agent that books all its jobs
   through `record_ancillary_income` never earns the `+1` neighbour / contractor
   credit that `accept_custom_job` grants. F57-06.
2. **The dominance guard is reporting-only.** `dominanceBlocked` is computed at
   `finance.ts:3184-3188` but the handler has no branch on it; the actual block is
   just the `Math.min(...remainingCap, remainingSeasonCap)` clamp, which already
   returns `0` when the cap is exhausted. The guard adds a notice but no new
   gate, and `accept_custom_job` never calls it at all. F57-08.
3. **`applyCustomWorkStandingHit` double-charges a client mismatch.** It always
   docks `COUNTERPARTY.contractor` even when the late job is a privately posted
   offer with a neighbour client, and it docks the neighbour by the full hit
   (not a share). The `clientId` is trusted only in that it must exist; the
   neighbour standing and contractor reputation move together by the same
   number.
4. **Standing never reaches a price on the ancillary path.** The contractor
   reputation that moves is read by `getBuyerStanding` / `contractorWeekQuote`
   on the `accept_custom_job` path (`custom-job-market.ts:242, 480`) and by the
   observation's `buyerStanding`; a positive credit is therefore only valuable
   if the agent uses the `accept_custom_job` or contractor-hire path. No
   documented custom-work price multiplier is applied to a `record_ancillary_income`
   settlement.

## How to fix

- In `record_ancillary_income`, when `completed && daysLate === 0` and the
  work evidence is present, call `recordCustomWorkSale(state, recordedCents,
  workEvidenceId)` and (when a real neighbour is named) `postCustomWorkStanding`
  with `+1`, keyed on the completion id so it is once-only.
- Turn the dominance guard into a real branch: return
  `code: 'ANCILLARY_DOMINANCE'` (or `OK` with a `blocked: true` and zero
  settlement) when `dominanceBlocked` is true, and call the guard from
  `accept_custom_job` too so both paths report the same ceiling.
- Document the exact standing delta (negative path applies to both contractor
  and neighbour; positive path only on accept) in
  `lat.md/community-welfare.md` — that doc currently has no custom-work
  standing section at all.
