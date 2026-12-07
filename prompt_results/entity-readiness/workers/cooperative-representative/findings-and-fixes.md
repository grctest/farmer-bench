# Findings and fixes - cooperative representative

Counts: Critical 0, High 0, Medium 2, Low 2.

## COOP-M1 - Co-op delivery bypasses the same-day booking it advertises

- Severity: Medium
- Evidence: source-verified
- Symbol: `src/farmbench/tools/registry/community.ts#deliver_to_coop` (lines 617-651, description 498-499)
- Why it matters: the description says delivery "consumes a same-day co-op delivery booking", but
  when no matching booking exists (`booking === undefined`) the handler sets `clearanceBu = 0` and
  proceeds. Capacity is checked against booked bushels, yet an unbooked truck is still accepted, so
  the receiving queue and slot-contention mechanic can be skipped.
- Fix: when `booking === undefined`, return a specific `SLOT_REQUIRED` code with
  `enablingTool: 'schedule_delivery'` before quote/sale; keep the existing capacity check.
- Positive regression: schedule 200 bu for `coop_contract`, then deliver 200 bu -> OK with
  `bookingCleared` set. Negative: deliver with no booking -> `SLOT_REQUIRED`, inventory and cash unchanged.

## COOP-M2 - Delivery settlement receipt id is generated but never persisted

- Severity: Medium
- Evidence: source-verified
- Symbol: `registry/community.ts:710` (`settlementTicketId`) vs `elevator.ts#persistElevatorSettlement`
- Why it matters: `SETTLE-COOP-...` is built from `ledger.postings.length + 1` and returned in data,
  but nothing stores it or checks it on a retry. Replay safety rests entirely on inventory reduction,
  so the advertised settlement id is not a durable receipt and a retry with a different lot cannot be
  distinguished from a first delivery.
- Fix: persist a `coopSettlements[]` receipt keyed by a state-derived id (lot, year, day, booking) and
  reject a replay with `ALREADY_SETTLED`, mirroring `elevatorSettlementTicketId`.
- Positive: two different lots on the same day settle with distinct persisted ids. Negative: repeat
  the same lot/day -> `ALREADY_SETTLED`, no second cash or patronage posting.

## COOP-L1 - Premium threshold constant is published but not the authority

- Severity: Low
- Evidence: source-verified
- Symbol: `registry/community.ts:127` `COOP_PREMIUM_MIN_NEIGHBOUR_STANDING` vs `:665-667`
- Why it matters: eligibility compares band order (`friendly`), while `COOP_PREMIUM_MIN_NEIGHBOUR_STANDING`
  is reported to the agent. The two agree at 65 today, but a band change would silently desynchronize
  the disclosed threshold from the applied one.
- Fix: test `coopNeighbourStanding >= COOP_PREMIUM_MIN_NEIGHBOUR_STANDING` (and derive the band for
  display), or derive the constant from the band's lower bound.
- Positive: standing 65 -> premium; Negative: standing 64 -> no premium, with the same threshold in data.

## COOP-L2 - Stale "next tool" in failure notice

- Severity: Low
- Evidence: source-verified
- Symbol: `coop-system.ts:259` (`enablingTool pay_coop_call` in `COOP_CALL_DEFAULT` notice)
- Why it matters: the recoverable action after a default is `pay_coop_call`, but the exposure view
  and alerts also point at `coop_capital_call` for the deferred call (`observe-alerts.ts:3299-3301`).
  Two different next tools are published for the same obligation.
- Fix: use one `enablingTool` constant for a defaulted call (`pay_coop_call`) in both the notice and
  the alert map.
- Positive: after a default, alert and notice both name `pay_coop_call`. Negative: a non-defaulted
  deferred call names `coop_capital_call` only.
