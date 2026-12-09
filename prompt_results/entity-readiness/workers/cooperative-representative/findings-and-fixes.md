# Findings and fixes - cooperative representative

Counts: Critical 0, High 0, Medium 2, Low 2.

Enhancement pass (source-first re-verification, no runtime probe): 3 confirmed, 0 corrected,
1 invalidated, 2 new. Enhanced counts: Critical 0, High 1, Medium 2, Low 3 (6 total).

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
- Re-verified: `src/farmbench/tools/registry/community.ts:617-651,783-786` (source-verified) -
  the capacity check counts only booked bushels and an unbooked delivery still settles.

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
- Re-verified: `registry/community.ts:710,834` (source-verified); the elevator counterpart exists at
  `src/farmbench/engine/elevator.ts:1252-1292` (`elevatorSettlementTicketId`,
  `persistElevatorSettlement`), so the proposed fix has a real template.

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
- Re-verified: `registry/community.ts:127,665-667,836` (source-verified) - the constant is reported
  but the band comparison is the applied authority.

## [INVALIDATED] COOP-L2 - Stale "next tool" in failure notice

- Invalidated because the two hints address different obligation states, not one obligation: a
  defaulted call is removed from `scheduled` (`coop-system.ts:242`) and its debt marker is paid by
  `pay_coop_call` (`registry/finance.ts:2247-2325`), while a deferred (not defaulted) call is settled
  by `coop_capital_call` (`registry/finance.ts:1938-2028`). The default notice
  (`coop-system.ts:259`) and the alert map (`observe-alerts.ts:3300`) already both name
  `pay_coop_call`; the `coop_capital_call` entries at `:3299` and `:3301` describe the deferred /
  cap-reached state. No conflicting next tool is published for the same state.
- Severity: Low (original; now invalidated)
- Evidence: source-verified
- Symbol: `coop-system.ts:259` (`enablingTool pay_coop_call` in `COOP_CALL_DEFAULT` notice)
- Why it matters: the recoverable action after a default is `pay_coop_call`, but the exposure view
  and alerts also point at `coop_capital_call` for the deferred call (`observe-alerts.ts:3299-3301`).
  Two different next tools are published for the same obligation.
- Fix: use one `enablingTool` constant for a defaulted call (`pay_coop_call`) in both the notice and
  the alert map.
- Positive: after a default, alert and notice both name `pay_coop_call`. Negative: a non-defaulted
  deferred call names `coop_capital_call` only.

---

## New findings (enhancement pass)

### NEW-01 (High) `settleDueCoopCapitalCalls` reuses a stale co-op snapshot across multiple due calls

- **Severity:** High (state corruption that trips an invariant - a harness fault - when two calls fall due on one day)
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls`
  (`:341-462`), stale capture at `:353`, overwrite at `:440-447`; invariant
  `src/farmbench/engine/state/invariants.ts#assertCoopState` (`:245-286`).
- **Why it matters:** `const coop = state.extendedSystems?.coop` is read once before the loop.
  Each settled item posts its ledger entry on `next.ledger`, but writes
  `coop.equityCents: coop.equityCents + callCents` from the stale snapshot. With two items due
  the same day and enough cash, the ledger holds both calls while `coop.equityCents` holds only
  the second, so `assertCoopState` sees `coop equity != coop_equity ledger` and throws a
  TypeError. `coop.capitalCallCents` also loses the first increment.
- **Reachability:** `schedule_coop_capital_call` can create `COOPCALL-<year>` with the same due
  day as the engine call: `scheduleEngineCoopCapitalCall` guards only its own id plus an
  applications key (`coop-system.ts:114-140`), and the tool's duplicate check sees only items
  that already exist (`registry/finance.ts:2091-2106`). Calling the tool on the engine issue
  day (day 30) before Night produces two calls due day 44; deferral shifts can also collide.
- **Exact fix:** re-read the current record each iteration
  (`const current = next.extendedSystems?.coop ?? coop`) and build the new record from
  `current`, or accumulate the settled total and apply it once after the loop.
- **Positive regression:** two due calls with sufficient cash settle both; `coop.equityCents`
  equals the `coop_equity` ledger balance and `capitalCallCents` increases by the sum.
- **Negative regression:** one due call settles exactly as before; insufficient cash still
  defers without a ledger post.

### NEW-02 (Low) `get_coop_equity` recommends `schedule_coop_capital_call` when a call is already scheduled

- **Severity:** Low (wrong next-tool hint; agent friction)
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/observe.ts:3382-3391` (`dueCall` ->
  `preferredTool = 'schedule_coop_capital_call'`); `tools/registry/finance.ts:2091-2106`
  (`CALL_ALREADY_SCHEDULED`).
- **Why it matters:** `dueCall` is true when any `coop_capital_call` item is already in
  `state.scheduled`, yet the published `enablingTool` then points at the tool that will
  immediately refuse with `CALL_ALREADY_SCHEDULED`. The actionable tools for that state are
  `coop_capital_call` (settle, when due) or waiting; an agent following the hint burns a call
  and gets no state change.
- **Exact fix:** choose `coop_capital_call` when the scheduled item is due (or overdue) and
  publish a "wait until due" notice otherwise; keep `schedule_coop_capital_call` only when no
  call exists.
- **Positive regression:** with a due call scheduled, the view returns
  `enablingTool: 'coop_capital_call'` and invoking it settles the call.
- **Negative regression:** with no call scheduled, the view still returns
  `schedule_coop_capital_call` and that tool succeeds.

---

## Enhancement pass summary

| ID | Original severity | Disposition |
|---|---|---|
| COOP-M1 | Medium | Confirmed |
| COOP-M2 | Medium | Confirmed |
| COOP-L1 | Low | Confirmed |
| COOP-L2 | Low | Invalidated - hints are state-specific and already consistent |
| NEW-01 | - | New High |
| NEW-02 | - | New Low |

Counts: confirmed 3, corrected 0, invalidated 1, new 2. No runtime probe was authorized; every
disposition is source-verified.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-COOP` - Co-op capital calls settle from live state, not a stale snapshot. Source: `engine/coop-system.ts`. Test: `tests/unit/engine/enh-coop-capital-calls.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
