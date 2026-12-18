# Stage 7 - Cancellation, penalties and failure modes

Fixed parameters: seed `farmbench-audit-baling-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour **not re-probed**.

## Verdict

**Partial.** Cancellation charges 25% of the locked cost exactly once (cash, or an uncovered payable when cash is short), drops contractor standing by 3, removes the booking and mints no feed or crew-days. Specific structured failures exist for peak exhaustion, missing field, wrong phase, below-quote offers and disabled external labour; `RangeError('CONTRACTOR_UNAVAILABLE')` is confined to a pure helper and is non-destructive. Two defects: booking-id reuse after removal can duplicate notice ids (invariant crash) or permanently block a later settlement (BAL-06), and the two-argument penalty helper prices a different basis (BAL-17).

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `cancel_contractor_booking` (`bookingId`/`booking_id`/`id`) | machinery, order 72.5, `M/A/E` | tool lines 1986-2036 | removes item | - | - | - | penalty posting | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | source-verified |
| Reachable | live `contractor_booking` id | `EXTERNAL_LABOR_GATED_TOOLS` includes it | - | - | - | external labour defaults true | - | - | `src/farmbench/tools/tool-codes.ts` lines 93-100 | source-verified |
| Executed | cancel | cash >= penalty | `settleBookingForfeiture` | item removed, notice added, standing -3 | - | notice id `NOTICE-CONTRACTOR-FORFEIT-<id>` | `CONTRACTOR_BOOKING_FORFEITED` | `contractor_expense`/`cash` or `accounts_payable` | `src/farmbench/engine/coop-system.ts#settleBookingForfeiture` | source-verified |
| Executed | expiry / missed window | Night | `settleDueContractorBookings` | same forfeiture | labour Night pass | deferral counters | `CONTRACTOR_BOOKING_EXPIRED` / `_WINDOW_MISSED` | same | `#settleDueContractorBookings` | source-verified |
| Effective | - | - | - | no field, grain or feed effect | - | - | - | cash/AP -25% | `#contractorBookingCancellationCents` | source-verified |
| Observable | - | - | - | - | - | - | baling alert names cancel + penalty | - | `#contractorBookingAlerts` | source-verified |
| Recoverable | rebook | `get_contractor_market` | - | - | - | - | `CONTRACTOR_UNAVAILABLE -> get_contractor_market` mapping | - | `src/farmbench/engine/observe-alerts.ts` lines 4408-4411 | source-verified |

## Trace

### 1. The 25% term

`CONTRACTOR_CANCELLATION_PCT = 0.25` (`contractor-capacity.ts` lines 122-123). The live basis is the locked cost: `cancellationPenaltyFromCostCents(lockedCostCents)` = `cancellationPenaltyCents(lockedCostCents, 1)` = `round(lockedCost * 0.25)` (`479-500`). The cancel tool computes it from `item.amountCents` (`machinery.ts` lines 2005-2006), refuses when cash is below it (`2007-2016`) and calls `settleBookingForfeiture` (`2017-2022`). The hire response and the observation quote the same figure (`hire-contractor.ts` lines 708-710; `observe-views.ts` lines 5493-5495; `observe-alerts.ts` lines 2934-2936).

The two-argument helper `cancellationPenaltyCents(rateCents, crewDays)` prices 25% of rate x crew-days. Since `crewDays = ceil(acres/10)`, that is roughly a tenth of the locked cost for a full field. No live caller passes crew-days today (only `cancellationPenaltyFromCostCents` with 1 is used), but the exported signature is a 10x unit trap for future callers. Recorded as BAL-17.

### 2. Standing

`settleBookingForfeiture` ends with `adjustReputation(state, COUNTERPARTY.contractor, -3, reason)` (`coop-system.ts` lines 785-815). The score is clamped to 0..100 by `adjustReputation` (`reputation.ts` lines 196-249). An honoured booking gets +2 at settlement (`coop-system.ts` lines 1427-1454) or at immediate hire (`hire-contractor.ts` lines 1261-1276).

### 3. No feed, cash or crew-days are minted

- Cash moves **out** by the penalty (or a payable is credited); no cash leg credits cash.
- The scheduled item is filtered out (`coop-system.ts` lines 789-792), releasing its crew-day reservation.
- No inventory is created and no field is touched. A cancelled hire cannot leave phantom feed: the forage seam is never written by the hire (Stage 2).

### 4. Failure paths

| Path | Result | Behaviour |
|---|---|---|
| Peak exhaustion / 0% remaining | `CONTRACTOR_UNAVAILABLE` + notice + `nextAvailableWeek` | no cash or booking (`hire-contractor.ts` lines 558-579, 726-747) |
| Nonexistent field | `UNKNOWN_FIELD` | unchanged (`285-288`) |
| Wrong phase (Night) | `PHASE_NOT_ALLOWED` | dispatcher gate (`dispatcher.ts` lines 1178-1191) |
| Below-quote offer | `VALIDATION_ERROR` with `quotedRatePerAcre` | unchanged (`586-601`, `755-771`) |
| External labour disabled | `EXTERNAL_LABOR_DISABLED` | dispatcher gate (`1194-1207`) |
| Rain-ruined swath | **not modelled on the hire** | the forage path prices rain/quality; the hire is indifferent (BAL-08) |
| `RangeError` from `contractorRate` at 0% | pure helper only | no live tool path reaches it with 0 (quote guards and `Math.max(1, ...)`); non-destructive |
| Rebooking | `get_contractor_market` | notice mapping `CONTRACTOR_UNAVAILABLE -> get_contractor_market` (`observe-alerts.ts` lines 4408-4411) |

### 5. Booking-id reuse (BAL-06)

Booking ids are `CONTRACTOR-<service>-<startDay>-<sequence>`, and the sequence is the first number not used by a **currently live** booking (`hire-contractor.ts` lines 615-621). Once a booking is removed, the same service/startDay reallocates the same id:

- **Duplicate notice (crash):** book baling day 20 -> cancel (`NOTICE-CONTRACTOR-FORFEIT-CONTRACTOR-baling-20-1`) -> rebook day 20 -> cancel again: the same notice id is appended twice. `assertStateInvariants` runs `assertUnique(state.notices...)` (`invariants.ts` lines 1394-1397) at the Night close and throws a `TypeError`.
- **Stuck booking:** after an honoured settlement, the settlement notice `NOTICE-CONTRACTOR-BOOKING-<id>` remains. A later booking that receives the same id hits the guard `if (next.notices.some(notice => notice.id === noticeId)) continue;` (`coop-system.ts` lines 1154-1155) and is skipped on every Night, never settling (and never expiring), while still counting as a NAV obligation.
- **Suppressed payable:** the uncovered-obligation once key embeds the item id (`contractor_booking_forfeiture:<id>`, `coop-system.ts` line 780; `obligations-night.ts` lines 330-338), so a second cashless forfeiture of a reused id posts no payable while still removing the item and docking standing.

The same-day rebook is possible because after cancellation there is no live booking to overlap and `startDay` is still in the future. The past-day path (BAL-04) makes the stale-notice case possible even when the day is already past.

### 6. Cancel availability

`cancel_contractor_booking` has no `available` predicate, but the dispatcher includes it in `EXTERNAL_LABOR_GATED_TOOLS`, so in a run configured with external labour disabled it is refused even for a booking restored from state. Since no shipped CLI flag writes `allowExternalLabor`, this is an edge recovery note rather than a live contradiction.

## Findings

- BAL-06 (High) - booking-id reuse: duplicate notice ids (invariant crash), stuck booking, suppressed payable.
- BAL-17 (Low) - two-argument penalty helper is a 10x unit trap.

## Not re-probed

The duplicate-notice crash and stuck-booking outcomes are derived by reading the id allocator, the notice guard and the uniqueness invariant. No runtime sequence was executed.
