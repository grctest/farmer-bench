# Stage 7 — Cancellation, penalties and failure modes (§3.7)

**Stage verdict: Partially functional. The explicit cancel action is source-verified; the penalty can be expired away without charge, and several named guard paths are source-verified as crashes or gaps. Evidence class: source-verified; runtime not re-probed.**

## Evidence matrix

| Claim | Exact source symbol | Class | Gate | Result |
|---|---|---|---|---|
| `CONTRACTOR_CANCELLATION_PCT = 0.25` | `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT` (71) | source-verified | Effective | pass |
| `cancellationPenaltyFromCostCents` charges 25% of locked cost | `contractor-capacity.ts#cancellationPenaltyFromCostCents` (359–363); `src/farmbench/tools/registry/machinery.ts#cancel_contractor_booking.invoke` (1451) | source-verified | Settled | pass |
| Cancelling party standing drops 3 | `machinery.ts` (1477–1492) `adjustReputation(..., -3, 'contractor booking cancelled')`; `src/farmbench/engine/reputation.ts#adjustReputation` (119–151) | source-verified | Settled | pass |
| No stand/cash/crew-days minted by cancel | `machinery.ts` (1459–1502): booking removed, cash debited by penalty only, no field mutation | source-verified | Effective | pass |
| Lapsed booking can avoid the penalty entirely | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` (421–478): after 3 deferrals or >7 days stale, booking is removed with `CONTRACTOR_BOOKING_EXPIRED` and **no** penalty, no reputation hit | source-verified | Settled / economic | **fail (CP-05)** |
| Peak exhaustion → `CONTRACTOR_UNAVAILABLE` | `machinery.ts` (1100–1109, 1201–1210), `contractor-capacity.ts#bookContractor` (301–317) | source-verified | Observable | pass |
| Missing field → `UNKNOWN_FIELD` | `machinery.ts` (994–997) | source-verified | Observable | pass |
| Wrong phase → `PHASE_NOT_ALLOWED` | `machinery.ts` entry phase `M/A/E` (891); `dispatcher.ts` (1106–1135) | source-verified | Reachable | pass |
| Below-quote rate → `VALIDATION_ERROR` | `machinery.ts` (1112–1129) | source-verified | Observable | pass |
| Immediate use without `plant_field` → `ENABLING_TOOL_REQUIRED` | `machinery.ts` (974–993) | source-verified | Observable | pass |
| No seed → `INSUFFICIENT_INVENTORY` | `registry-work-order-planting.ts` (1044–1058); `input-market.ts#requireSeedInventoryForPlantOrder` (1253–1267) | source-verified | Observable | pass |
| Cold soil → `COLD_SEEDBED_ZERO_YIELD` | `registry-work-order-planting.ts` (913–944) | source-verified | Observable | pass |
| External labour disallowed → hidden + `EXTERNAL_LABOR_DISABLED` | `registry.ts#availableToolsForState` (510–512); `dispatcher.ts` (967–979); `tool-codes.ts#EXTERNAL_LABOR_GATED_TOOLS` (95–100) | source-verified | Reachable | pass |
| Harness-survivable `RangeError` with rebooking path | `CONTRACTOR_UNAVAILABLE` result is non-throwing and carries `nextAvailableWeek` (`contractor-capacity.ts` 312–317); but fractional acres reach `postLedgerEntry` which throws `TypeError` (`ledger.ts#validateEntries` 402–406) | source-verified | Observable / recoverable | **partial — fail (CP-03)** |
| Cancellation tool gated when external labour disabled | `cancel_contractor_booking` absent from `EXTERNAL_LABOR_GATED_TOOLS` (`tool-codes.ts` 95–100) | source-verified | Reachable | drift (CP-12) |

## Full trace

- **Public tool/action + exact schema.** `cancel_contractor_booking` (phase `M/A/E`, action `cancel_booking`, generated closed schema with `bookingId`/`booking_id`/`id` from `input-schema-fallbacks.json#tools.cancel_contractor_booking`); `hire_contractor` booking/rebooking with `startDay`.
- **Registration / availability predicate.** `machinery.ts#machineryToolEntries` orders 72 and 72.5; `registry.ts#availableToolsForState`; dispatcher `EXTERNAL_LABOR_GATED_TOOLS` covers hire but not cancel.
- **Handler.** `machinery.ts#cancel_contractor_booking.invoke` (1437–1503): lookup (1439–1449), penalty (1451), cash check (1452–1458), ledger (1459–1475), state removal + reputation (1477–1492).
- **Engine mutation.** Remove one `scheduled` item; post 25% penalty; `adjustReputation(-3)`. Night settlement removes a due item after charging full cost (`coop-system.ts` 500) or expires it penalty-free (`coop-system.ts` 429–446).
- **Scheduler / Night caller.** `labor-system.ts#runNightDomainPasses` (606–611) → `coop-system.ts#settleDueContractorBookings` (402–515).
- **Persisted state + invariants.** Booking id uniqueness (`machinery.ts` 1135–1143), booking cap (`FOUNDATION_BOUNDS.maxContractorTerms`, 1081–1090). Deferral count stored on `programsState.funds['contractor_booking_deferrals:<id>']` (`coop-system.ts` 421–422, 457–463).
- **Observation / alert.** `CONTRACTOR_BOOKING_SETTLED`, `CONTRACTOR_BOOKING_DEFERRED`, `CONTRACTOR_BOOKING_EXPIRED` notices (`coop-system.ts` 417, 464–474, 434–444). No `enableTool` on the expiry notice.
- **Ledger / NAV settlement.** Cancel 25% debits `contractor_expense` / credits `cash` (`machinery.ts` 1459–1475). Expiry posts nothing (CP-05). Full-cost Night posting (`coop-system.ts` 480–492).
- **Exact source symbols.** `machinery.ts#cancel_contractor_booking`, `#hire_contractor`; `contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT`, `#cancellationPenaltyFromCostCents`; `coop-system.ts#settleDueContractorBookings`; `reputation.ts#adjustReputation`; `ledger.ts#validateEntries`.

## Findings

CP-03, CP-05, CP-12. Runtime not re-probed.
