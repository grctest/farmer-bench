# Stage 7 — Cancellation, penalties and failure modes

**Claim scope.** Verify 25% `CONTRACTOR_CANCELLATION_PCT`, `cancellationPenaltyCents`, −3 standing, no minted grain/cash/crew-days, and specific harness-survivable failures with rebooking paths. All **source-verified**; runtime not re-probed.

## Evidence matrix

| Claim | Source symbols (file:line) | Evidence class | Result |
|---|---|---|---|
| Cancel fraction is 0.25 | `contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT:71`; `#cancellationPenaltyCents:343–354` (`Math.round(rate*crewDays*0.25)` at `:353`); `#cancellationPenaltyFromCostCents:359–363` | source-verified | pass |
| Cancellation debits 25% of locked cost once | `machinery.ts#cancel_contractor_booking:1437–1503` — locked cost `:1450`, penalty `:1451`, funds check `:1452–1458`, ledger `:1459–1475`, item removed `:1485–1487` | source-verified | pass |
| Standing drops by 3 | `machinery.ts:1476–1492` calls `adjustReputation(..., -3, 'contractor booking cancelled')`; `reputation.ts#adjustReputation:119–151` | source-verified | pass |
| No grain/cash/crew-days minted on cancel | Cancellation only posts penalty, removes the scheduled item and changes reputation (`:1476–1492`); no inventory or work-order write | source-verified | pass |
| No phantom delivery receivable | No `sellSpot`/receivable call anywhere in the hire/cancel/Night path (`machinery.ts:894–1503`, `coop-system.ts:402–515`) | source-verified | pass |
| Peak exhaustion → `CONTRACTOR_UNAVAILABLE` | `contractor-capacity.ts:312–317`; `machinery.ts:1100–1110`, `:1201–1210` | source-verified | pass |
| Missing field / energy site → specific code | `machinery.ts:994–1000` → `UNKNOWN_FIELD` / `FIELD_IS_ENERGY_SITE` | source-verified | pass |
| Wrong phase / disallowed external labor | `dispatcher.ts:1014–1035` (`PHASE_NOT_ALLOWED`), `:966–979` (`EXTERNAL_LABOR_DISABLED`); phase declaration not rechecked (CT-11) | source-verified | partial |
| Below-quote rate → validation rejection | `machinery.ts:1115–1129` → `VALIDATION_ERROR` with `quotedRatePerAcre`; immediate branch derives the rate so it cannot be below quote (`:1212`) | source-verified | pass |
| CDL/axle violation on real delivery | CDL gate live for hired hands (`scheduler/index.ts:293–304`); axle helper unwired (CT-17) | source-verified | partial |
| Harness-survivable `RangeError` with rebooking path | `bookContractor` throws `RangeError` only for non-positive/invalid crew-days (`contractor-capacity.ts:275–277`), which the handler pre-validates via `ceil(acres/10)`; normal exhaustion returns a typed result, not a throw. The fractional-acre path throws a `TypeError` at Night instead (CT-01) | source-verified | **fail (CT-01)** |
| Booking-limit / stale booking guards | `machinery.ts:1081–1090` → `BOOKING_LIMIT_EXCEEDED`; `coop-system.ts:425–447` expiry, `:448–478` three-deferral cap | source-verified | pass |

## Full trace

- **Public tool/action + exact schema.** `cancel_contractor_booking` (action `cancel_booking`, `phase 'M/A/E'`, generated closed schema keys include `bookingId`/`id` but not `booking_id` — CT-14); `hire_contractor` for rebooking; `get_contractor_market` to find `nextAvailableWeek`.
- **Registration/availability predicate.** Single registration at `machinery.ts:1429–1436`; same phase + external-labor gating as the hire tool.
- **Handler.** `cancel_contractor_booking` `invoke` (`machinery.ts:1437–1503`): lookup by id and kind (`:1439–1449`), penalty from persisted `amountCents` (`:1450–1451`), cash guard (`:1452–1458`), single balanced posting (`:1459–1475`), removal + `−3` standing (`:1476–1492`).
- **Engine mutation.** Only `ledger`, `finance.cashCents`, `scheduled`, `reputation` change. No `inventory`, `fields`, `workOrders` or receivables change.
- **Scheduler/Night caller.** A cancelled item is gone from `state.scheduled`, so `coop-system.ts#settleDueContractorBookings:409–414` will not see it on any later Night; no cancellation notice beyond the response data. Deferred/expired items are handled at Night (`:425–478`).
- **Persisted state + invariants.** Reputation score bounded 0..100 (`reputation.ts:38–40`, `invariants-community.ts:59–89`); ledger balanced (`ledger.ts#assertLedgerBalanced`); unique scheduled ids (`invariants.ts:831–832`). Fractional `amountCents` from CT-01 breaks this class of invariant at settlement.
- **Observation/alert.** Success response echoes `bookingId`, `service`, `fieldId`, `lockedCostCents`, `penaltyCents`, `cancellationPct` (`machinery.ts:1493–1502`). Failure codes are specific (`UNKNOWN_BOOKING`, `INSUFFICIENT_FUNDS`, `CONTRACTOR_UNAVAILABLE`, `VALIDATION_ERROR`, `BOOKING_LIMIT_EXCEEDED`).
- **Ledger/NAV settlement.** Penalty posted once as `contractor_expense`/`cash` (`:1459–1475`); cash is the only NAV channel affected (`scoring.ts:635`). No receivable is created.
- **Evidence class:** source-verified; runtime not re-probed.

## Gates

- **Exposed:** pass with alias gap (CT-14).
- **Reachable:** pass — cancel is available in M/A/E with cash guard.
- **Executed:** pass — cancellation mutates the real scheduled item and posts once.
- **Effective:** pass — penalty and −3 are applied exactly once; no phantom assets.
- **Observable+recoverable:** pass — specific codes plus `nextAvailableWeek` rebooking hint; partial for `booking_id` alias (CT-14).
- **Settled+durable:** partial — no phantom receivable, but fractional bookings can crash Night (CT-01).
- **Repeatable+economical:** not verifiable; guard paths are source-evident.

Findings: CT-01, CT-11, CT-14, CT-17.
