# Stage 7 - Cancellation, penalties and failure modes

**Gate:** `CONTRACTOR_CANCELLATION_PCT = 0.25` and `cancellationPenaltyCents` charge 25% of the locked cost; the cancelling party's standing drops by 3; no stand, cash or crew-days are minted. Specific paths must exist for peak exhaustion, missing field, wrong phase, below-quote rate, immediate use without `plant_field`, no seed, cold soil, external labour disallowed, and a harness-survivable `RangeError` with a rebooking path.

**Basis:** seed `farmbench`, ruleset `realism_v1`, canonical `standard` opening, 365 days / 1,460 ticks. Source-only; runtime not re-probed.

## Evidence matrix

| # | Claim | Evidence (current source) | Class |
|---|---|---|---|
| 7.1 | The cancellation rate is 25% | `CONTRACTOR_CANCELLATION_PCT = 0.25` (`src/farmbench/engine/contractor-capacity.ts:122-123`); duplicate literal `CONTRACTOR_BOOKING_CANCELLATION_PCT = 0.25` (`src/farmbench/engine/coop-system.ts:722-723`) | source-verified |
| 7.2 | The live penalty is 25% of locked cost | `cancel_contractor_booking` uses `cancellationPenaltyFromCostCents(item.amountCents)` (`src/farmbench/tools/registry/machinery.ts:2005-2006`); `cancellationPenaltyFromCostCents(cost) = cancellationPenaltyCents(cost, 1)` (`contractor-capacity.ts:496-500`); Night forfeiture uses `contractorBookingCancellationCents(item.amountCents)` (`coop-system.ts:728-733, 746-748`) | source-verified |
| 7.3 | The public helper's units are wrong for its documented purpose | `cancellationPenaltyCents(rateCents, crewDays) = round(rateCents * crewDays * 0.25)` (`contractor-capacity.ts:480-491`) treats a per-acre rate as per-crew-day; for a 40-acre field (`crewDays = 4`) it returns one tenth of the true penalty. The alias is exported publicly (`src/farmbench/public/engine-operations.ts:32`) | source-verified (finding CP-13) |
| 7.4 | Cancelling docks 3 standing | `settleBookingForfeiture` ends with `adjustReputation(..., COUNTERPARTY.contractor, -3, reason, clock)` (`coop-system.ts:785-815`) | source-verified |
| 7.5 | No stand, cash or crew-days are minted | The forfeiture debits `contractor_expense` and credits `cash` (or books an uncovered payable) (`coop-system.ts:752-784`); it removes the scheduled item (790-792); no crop write | source-verified |
| 7.6 | Insufficient cash for the cancellation is refused | `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'` (`machinery.ts:2007-2016`); the Night lapse path instead books an uncovered obligation (`coop-system.ts:776-784`) | source-verified |
| 7.7 | Peak exhaustion path | `CONTRACTOR_UNAVAILABLE` from `bookContractor` (`contractor-capacity.ts:418-435`) |
| 7.8 | Missing-field path | `UNKNOWN_FIELD` (`hire-contractor.ts:285-288`) |
| 7.9 | Wrong-phase path | `PHASE_NOT_ALLOWED` from the dispatcher's interactive-clock gate (`dispatcher.ts:1242-1262`) |
| 7.10 | Below-quote path | `VALIDATION_ERROR` with `quotedRatePerAcre` (`hire-contractor.ts:586-601, 756-771`) |
| 7.11 | Immediate-use path | `ENABLING_TOOL_REQUIRED` + `plant_field` (`hire-contractor.ts:261-284`) |
| 7.12 | No-seed path | `INSUFFICIENT_INVENTORY` + `order_input` (`input-market.ts:1457-1471`) |
| 7.13 | Cold-soil path | Warning, or `COLD_SEEDBED_ZERO_YIELD` at zero predicted quality (`registry-work-order-planting.ts:1442-1465`) |
| 7.14 | External-labour path | Tool hidden (`registry.ts:1071-1073`) and call rejected `EXTERNAL_LABOR_DISABLED` (`dispatcher.ts:1190-1207`) |
| 7.15 | The `RangeError` path is not harness-survivable | `contractorRate` throws a bare `RangeError('CONTRACTOR_UNAVAILABLE')` at ≤0 remaining (`commercial-helpers.ts:20-22`); `classifyToolError` maps an unexpected throw to `HARNESS_ERROR` (`src/farmbench/tools/tool-codes.ts`), not a domain rejection with a rebooking path. No live caller reaches it (all guard remaining > 0: `machinery.ts:436-438`, `hire-contractor.ts:162-168`, `tile-drainage.ts:152-156`) | source-verified (finding CP-18) |

## Full trace

- **Public tool / action / schema:** `cancel_contractor_booking { bookingId | booking_id | id }` (`machinery.ts:1983-2037`, phase M/A/E); Night forfeiture through the labor Night pass.
- **Registration / availability predicate:** `machineryToolEntries`; no external-labour gate on cancellation.
- **Handler:** `cancel_contractor_booking` invoke; `settleBookingForfeiture` (`coop-system.ts:740-816`); `settleDueContractorBookings` (`1138-1457`).
- **Engine mutation:** `contractor_expense`/`cash` (or payable) posting; `scheduled` item removal; `reputation.counterparties.contractor` -3.
- **Scheduler / Night caller:** `runNightDomainPasses` (`labor-system.ts:550-555`).
- **Persisted state / invariants:** ledger balanced (`assertLedger`), reputation 0..100 (`invariants-community.ts:199-229`), notice/scheduled id uniqueness (`invariants.ts:1394-1401`).
- **Observation / alert:** forfeiture notice with service enabling tool (`coop-system.ts:793-808`); cancel result data (`machinery.ts:2023-2034`).
- **Ledger / NAV settlement:** 25% penalty debited; remaining 75% of the booked liability released.
- **Exact source symbols:** `CONTRACTOR_CANCELLATION_PCT`, `CONTRACTOR_BOOKING_CANCELLATION_PCT`, `cancellationPenaltyCents`, `cancellationPenaltyFromCostCents`, `contractorBookingCancellationCents`, `settleBookingForfeiture`, `cancel_contractor_booking`.
- **Evidence class:** source-verified.

## Assessment

**Partial.** On every live path the penalty is exactly 25% of the locked cost, the cancelling party loses 3 standing, and nothing is minted - the booking's remaining liability is released and the crew-days become available again. The exported `cancellationPenaltyCents(rate, crewDays)` helper is dimensionally wrong (CP-13), and the zero-capacity `RangeError` is a harness error rather than a typed, recoverable rejection (CP-18), though no live caller reaches it.
