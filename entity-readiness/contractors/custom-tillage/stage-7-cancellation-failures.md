# Stage 7 — Cancellation, penalties and failure modes

Stage verdict: **Partially functional**. Cancellation charges exactly 25% of locked cost, drops standing by 3, removes the booking, and is non-destructive when cash is short; several advertised refusal modes are either absent on the hire path or only advisory.

Persona: fixed seed `farmbench`, `standard`, one conventional field with an existing future `till` booking, 365-day horizon. Dispatcher probes **not authorized**; runtime **not re-probed**.

## Evidence matrix

| Material claim | Exact source symbol (file:line) | Evidence class |
|---|---|---|
| Cancellation constant 0.25 | `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT` :71 | source-verified |
| Penalty = 25% of locked cost, once | `contractor-capacity.ts#cancellationPenaltyCents` :343-354; `#cancellationPenaltyFromCostCents` :359-363; `src/farmbench/tools/registry/machinery.ts#cancel_contractor_booking.invoke` :1450-1451 | source-verified |
| Standing −3 on cancel | `machinery.ts#cancel_contractor_booking` :1477-1492 (`adjustReputation(...,-3,...)`) | source-verified |
| Booking removed; no field effect; cash reduced by penalty only | `machinery.ts` :1476-1492 (`scheduled` filter :1485-1487; cash :1482; ledger :1459-1475) | source-verified |
| Insufficient cash → `INSUFFICIENT_FUNDS`, state unchanged | `machinery.ts` :1452-1458 | source-verified |
| Unknown booking → `UNKNOWN_BOOKING`, state unchanged | `machinery.ts` :1439-1449 | source-verified |
| Peak exhaustion → `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek` | `machinery.ts` :1100-1109 and :1201-1211; `contractor-capacity.ts#bookContractor` :312-317 | source-verified |
| Missing field → `UNKNOWN_FIELD` | `machinery.ts` :994-997 | source-verified |
| Wrong phase → `PHASE_NOT_ALLOWED` at dispatcher | `registry.ts#availableToolsForState` :498-517; `dispatcher.ts#invokeToolCore` :1014-1035, :1106-1135 | source-verified |
| Below-quote rate → `VALIDATION_ERROR` only on bookOnly path | `machinery.ts` :1112-1129; immediate path ignores caller rate :1212-1213 | source-verified |
| External labour disallowed → tool hidden + dispatcher rejection | `registry.ts` :510-512; `dispatcher.ts` :968-979 | source-verified |
| No-till / untrafficable refusal codes do not exist on this tool | `machinery.ts` :894-1425 (no such code); compare `registry-work-orders.ts#createOperationWorkOrder` :203-213 | source-verified |
| Bare `RangeError` classified as harness fault, not agent rejection | `src/farmbench/core/errors.ts#classifyToolError`; `dispatcher.ts#invokeToolCore` :1390-1406; `lat.md/code-quality-improvements.md#Error handling and trust boundaries` :9 | source-verified / committed-artifact |
| `booking_id` alias accepted by handler but absent from closed schema/normalizer | `machinery.ts` :1439; `input-schema-fallbacks.json#tools.cancel_contractor_booking`; `registry-types.ts#TOOL_ARG_ALIASES` :206-269 | source-verified |
| Design intent: 25%, −3, peer exhaustion, no cash/crew-day mint, rebooking path | `lat.md/machinery-labor.md#Contractor capacity` :43-47; `lat.md/error-model.md#Tool result codes` :13-19 | committed-artifact |

## Full trace

- **Public tool/action + exact schema.** `cancel_contractor_booking`, domain `machinery`, action `cancel_booking`, phase `M/A/E`, generated closed schema whose JSON per-tool keys include `bookingId` but not `booking_id` (`input-schema-fallbacks.json#tools.cancel_contractor_booking`; `registry.ts#TOOL_REGISTRY` :389-428). `hire_contractor` supplies the failure codes. **Evidence: source-verified.**
- **Registration/availability predicate.** Single entries at `machinery.ts#machineryToolEntries` orders 72 and 72.5; phase and external-labour filtering as above. **Evidence: source-verified.**
- **Handler.** `machinery.ts#cancel_contractor_booking.invoke` :1437-1503; `hire_contractor.invoke` failure branches :964-970 (`UNKNOWN_SERVICE`), :995-997, :1003-1009, :1100-1109, :1120-1129, :1201-1211. **Evidence: source-verified.**
- **Engine mutation.** On cancel: `state.scheduled` item removed, `finance.cashCents` reduced by penalty, `ledger` posted once, `reputation.counterparties.contractor.score` −3. No field or machinery mutation. **Evidence: source-verified.**
- **Scheduler/Night caller.** Cancellation is synchronous in the tool; a due-but-uncancelled booking is instead resolved by `coop-system.ts#settleDueContractorBookings` :402-515 (Night). Expired bookings emit `CONTRACTOR_BOOKING_EXPIRED` :437-443 with no penalty and no standing change. **Evidence: source-verified.**
- **Persisted state + invariants.** Booking removal and standing persist in `state.scheduled` and `state.reputation`; `assertStateInvariants` validates ledger/cash agreement (`invariants.ts` :699, :967-968). **Evidence: source-verified.**
- **Observation/alert.** Rejection data includes `nextAvailableWeek` (:1107, :1208) as the rebooking hint; no enabling-tool field on cancellation success, and no no-till/trafficability alert. **Evidence: source-verified.**
- **Ledger/NAV settlement.** Cancellation posts one `contractor_expense`/`cash` pair for the penalty (:1459-1475); the original locked cost is never charged because the item is removed before Night settlement. **Evidence: source-verified.**
- **Exact source symbols.** `contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT#cancellationPenaltyCents#cancellationPenaltyFromCostCents#bookContractor`, `machinery.ts#hire_contractor#cancel_contractor_booking`, `reputation.ts#adjustReputation`, `coop-system.ts#settleDueContractorBookings`, `dispatcher.ts#invokeToolCore`. **Evidence: source-verified.**

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | Both tools registered once and provider-visible. |
| Reachable | Pass | Cancellation needs an existing booking id and cash for the penalty. |
| Executed | Pass | Handler mutates as advertised. |
| Effective | Pass | 25% and −3 applied once; no field effect minted. |
| Observable/recoverable | Partial | Rebook hint present but not crew-day-fit aware; no no-till/wet refusal (CT-01, CT-03, CT-05). |
| Settled/durable | Pass | One penalty posting; booking removed. |
| Repeatable/economical | Not verifiable | No authorized probe; expiry path has no penalty by design. |

Findings: CT-01, CT-02, CT-03, CT-05, CT-07, CT-16 (see [findings-and-fixes.md](findings-and-fixes.md)).
