# Stage 7 — Cancellation, penalties and failure modes

Persona: seed `farmbench-audit-baling-2026`, `standard`, default opening, 365-day horizon. **Source-verified**; no runtime probe.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `cancel_contractor_booking` registered once (`machinery.ts:1428-1505`) |
| Reachable | Pass | phase `M/A/E`; booking must exist |
| Executed | Pass (source) | penalty posted, booking removed, reputation −3 |
| Effective | Pass | 25% of locked cost charged; no feed/cash/crew-days minted |
| Observable + recoverable | Partial | specific codes; no explicit rebooking alert (CB-04) |
| Settled + durable | Partial | explicit cancel is correct; **expired/deferred bookings lose the penalty** (CB-06) |
| Repeatable + economical | Partial | fractional-acres guard still crashes (CB-01) |

## Evidence matrix

| Claim | Exact source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| `CONTRACTOR_CANCELLATION_PCT = 0.25` | `contractor-capacity.ts:71` | source-verified | Pass |
| `cancellationPenaltyCents = round(rate*crewDays*0.25)` | `contractor-capacity.ts:343-354` | source-verified | Pass |
| Handler penalty = 25% of **locked cost** | `machinery.ts:1451` (`cancellationPenaltyFromCostCents` → `contractor-capacity.ts:359-363` → `cancellationPenaltyCents(lockedCostCents,1)`) | source-verified | Pass |
| Cancelling standing −3 | `machinery.ts:1477-1492` (`adjustReputation(..., -3, ...)`) | source-verified | Pass |
| No feed/cash/crew-days minted on cancel | handler only posts penalty, filters `scheduled` (`machinery.ts:1459-1487`); no inventory write | source-verified | Pass |
| Peak exhaustion path | `machinery.ts:1100-1110,1201-1210`; `contractor-capacity.ts:283-317` | source-verified | Pass |
| Missing field / wrong phase / below quote / external labour disallowed | `machinery.ts:994-997`, `registry.ts:452-468,510-512`, `machinery.ts:1115-1129` | source-verified | Pass |
| Rain-ruined swath path | farmer-owned; contractor handler ignores weather — no phantom feed | source-verified | Pass |
| Harness-survivable `RangeError` with rebooking | `bookContractor` failure is converted to result code (`machinery.ts:1100-1110`); raw `RangeError` from `contractorRate` would be HARNESS_ERROR (`tool-codes.ts:667-681`) but is guarded at `contractor-capacity.ts:251` | source-verified | Partial (no rebooking alert — CB-04) |
| Cancelled hire leaves no phantom feed | booking removed from `scheduled`; no feed seam touched | source-verified | Pass |
| Expired/deferred booking penalty | `coop-system.ts:425-447` drops expired bookings with a notice only; no 25% penalty | source-verified | **Fail (CB-06)** |
| Cancellation term is caller-checked | `machinery.ts:1065-1080` rejects any `cancellationPct !== 0.25` | source-verified | Pass |

## Full trace

- **Public tool/action + schema:** `cancel_contractor_booking` `{bookingId|booking_id|id}`; keys in `input-schema-fallbacks.json`. `hire_contractor` enforces `cancellationPct` at booking.
- **Registration/availability predicate:** `registry.ts:498-517`; phase `M/A/E` (`machinery.ts:1434`).
- **Handler:** `machinery.ts:1437-1502` (lookup `1439-1445`, penalty/insufficient-cash `1451-1458`, ledger `1459-1475`, state + reputation `1477-1492`).
- **Engine mutation:** `state.scheduled` filtered; `state.ledger` gains a balanced posting; `state.finance.cashCents` reduced; `state.reputation.contractor.score` −3.
- **Scheduler/Night caller:** alternative failure path is `settleDueContractorBookings` (`coop-system.ts:402-515`) which defers on insufficient cash (`448-477`) and expires after 7 days (`425-447`) — the CB-06 gap.
- **Persisted state + invariants:** booking removal is durable; `invariants.ts:831-832` checks scheduled id uniqueness; no invariant requires penalty on expiry.
- **Observation/alert:** notice codes `CONTRACTOR_BOOKING_DEFERRED`, `CONTRACTOR_BOOKING_EXPIRED`, `CONTRACTOR_BOOKING_SETTLED` (`coop-system.ts:441,471,508`); no rebooking-next-action alert (CB-04).
- **Ledger/NAV settlement:** penalty is the *only* charge on cancel; the full locked cost is not charged (by design); NAV reduced by penalty.
- **Exact source symbols:** as in the matrix. Evidence class **source-verified**.

## Stage verdict

Explicit cancellation is **source-verified functional**; expiry/deferral bypasses the penalty (CB-06) and the rebooking alert is absent (CB-04).
