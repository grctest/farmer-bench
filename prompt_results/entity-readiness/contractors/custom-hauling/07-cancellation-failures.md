# Stage 7 — Cancellation, penalties and failure modes

**Audit record.** Seed `audit-hauling-2026` · ruleset `standard` · opening `buildStartingState` (F-001 40 acres; base locked cost 28,000c, penalty 7,000c) · horizon 365 days / 1,460 ticks. Runtime not re-probed.

**Stage verdict: Partially functional.** The 25% term, standing hit and failure codes are correct, but recycled booking ids make the cancellation path fail after a cancel/rebook cycle.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Verdict |
|---|---|---|---|---|
| 7.1 | `CONTRACTOR_CANCELLATION_PCT = 0.25` | source-verified | `contractor-capacity.ts` (123); a second literal `CONTRACTOR_BOOKING_CANCELLATION_PCT = 0.25` in `coop-system.ts` (723) |
| 7.2 | The penalty is 25% of the locked cost | source-verified | `cancellationPenaltyFromCostCents` → `cancellationPenaltyCents(cost, 1)` = `round(cost × 0.25)` (`contractor-capacity.ts:479-500`); `coop-system.ts#contractorBookingCancellationCents` (729–733) |
| 7.3 | Cancelling charges the penalty and drops contractor standing by 3 | source-verified | `cancel_contractor_booking` (`machinery.ts:1983-2037`); `settleBookingForfeiture` (`coop-system.ts:740-816`): ledger 754–775 or `postUncoveredObligation` 776–784, `adjustReputation(-3)` 787–814 |
| 7.4 | No grain, cash or crew-days are minted by a cancellation | source-verified | Only `contractor_expense` debit / cash credit (or AP) and item removal; no inventory or field write |
| 7.5 | A cancelled recorded-only hire leaves no phantom delivery receivable | source-verified | The booking never creates a receivable or elevator lot; `state.elevator` is untouched (`coop-system.ts:1414-1426`) |
| 7.6 | Peak exhaustion is a specific, recoverable refusal | source-verified | `CONTRACTOR_UNAVAILABLE` + `nextAvailableWeek` + notice (`hire-contractor.ts:558-579, 726-747`) |
| 7.7 | Missing field / wrong phase / below-quote / external-labour-disabled refusals are specific | source-verified | `UNKNOWN_FIELD` (285–288); `PHASE_NOT_ALLOWED` (`dispatcher.ts:1178-1192`); `VALIDATION_ERROR` with `quotedRatePerAcre` (586–601, 755–771); `EXTERNAL_LABOR_DISABLED` (`dispatcher.ts:1194-1207`) |
| 7.8 | No harness-survivable `RangeError` escapes the hire path | source-verified | `contractorRate` throws at 0% (`commercial-helpers.ts:20-22`) but every caller guards (`bookContractor` only calls it on success, `contractor-capacity.ts:401-405`; `contractorWeekQuote` guards at 350–353; `tilingRatePerAcre` floors at 1, `hire-contractor.ts:162-169`; `publishedRatePerAcreCents` guards, `machinery.ts:436-438`) |
| 7.9 | Cancelling twice after a cancel/rebook cycle works | source-verified | **Fail**: booking ids omit the year and are drawn only from live bookings (`hire-contractor.ts:615-621`); `settleBookingForfeiture` appends the literal `NOTICE-CONTRACTOR-FORFEIT-${item.id}` (`coop-system.ts:796`) with no uniqueness check; the second cancel duplicates a notice id and `assertUniqueIds` (`state/invariants.ts:1394-1397`) rejects the returned state in the dispatcher (`dispatcher.ts:1618-1639`) → `VALIDATION_ERROR` `INVARIANT_VIOLATION`, booking not cancelled (HL-H2) |
| 7.10 | A later booking with a recycled id still settles | source-verified | **Fail**: `settleDueContractorBookings` skips any due item whose `NOTICE-CONTRACTOR-BOOKING-${item.id}` already exists (`coop-system.ts:1154-1155`), and that notice persists across years; the item is never settled or removed (HL-H2) |

## Full trace

| Layer | Detail |
|---|---|
| Public tool/action and schema | `cancel_contractor_booking` `{bookingId \| booking_id \| id}`; `hire_contractor` for the booking; `get_contractor_market` for quotes. |
| Registration and availability predicate | `cancel_contractor_booking` is registered in `machineryToolEntries` (`machinery.ts:1983-2037`), phase `M/A/E`, not hidden by `availableToolsForState`, but dispatcher-gated by `EXTERNAL_LABOR_GATED_TOOLS` (HL-M... see findings). |
| Handler | `cancel_contractor_booking` inline invoke; `settleBookingForfeiture` engine helper. |
| Engine mutation | Ledger/AP, `scheduled` removal, `reputation` update, notice append. |
| Scheduler/Night caller | Cancellation tool is synchronous; the Night lapse path is `settleDueContractorBookings`. |
| Persisted state and invariants | `NOTICE-CONTRACTOR-FORFEIT-<id>`; `contractor_booking_deferrals:<id>` funds key is never cleared; `assertUniqueIds` on notices. |
| Observation/alert | Cancel result returns `lockedCostCents`, `penaltyCents`, `cancellationPct`; booking alerts for till/bale/plant only. |
| Ledger/NAV settlement | Penalty debits `contractor_expense`; if cash-poor at Night it becomes `accounts_payable`. |
| Exact source symbols | `CONTRACTOR_CANCELLATION_PCT`, `cancellationPenaltyCents`, `cancellationPenaltyFromCostCents`, `settleBookingForfeiture`, `cancel_contractor_booking`. |
| Evidence class | source-verified. |

## Detail

The penalty math is right and single-shot in the normal path: a 28,000c booking forfeits exactly 7,000c, the item is removed, and contractor standing falls from 50 to 47 (clamped 0..100). The Night lapse path posts the same 25% and the same −3, using accounts payable when cash is short, so lapsing is never cheaper than cancelling. A recorded-only hire leaves no receivable or elevator ticket behind.

The cancellation *identity* is the weak point. Sequence reachable on day 1–3 of year 0:

1. `hire_contractor {service:'hauling', fieldId:'F-001', startDay:5}` → booking `CONTRACTOR-hauling-5-1`.
2. `cancel_contractor_booking` → penalty 25%, notice `NOTICE-CONTRACTOR-FORFEIT-CONTRACTOR-hauling-5-1`.
3. Re-book the same service/day → the sequence is recomputed from live bookings only, so the id is `CONTRACTOR-hauling-5-1` again.
4. `cancel_contractor_booking` → a second identical notice id is appended; the dispatcher's invariant check rejects the whole call.

The agent is then left with a live booking it cannot cancel (only settle in full or let it lapse), and the deferred/expiry notices share the same id space. In a multi-year run the settlement-notice guard additionally disables settlement for the recycled id forever while NAV keeps counting its locked cost. The `contractor_booking_deferrals:<id>` counter is also shared across the reuse.

## Findings raised

- HL-H2 (High) — recycled booking identity corrupts notice ids and settlement.
- HL-L3 (Low) — the public two-argument penalty helper prices a different basis.
