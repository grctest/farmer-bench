# Stage 4 — Booking, lead time and capacity

Stage verdict: **Partially functional**. `bookContractor` is live, rejects a missing field, derives crew-days from acres, and cannot be bribed with a higher offer; but acreage is not required to be a safe integer, the booked acreage is not persisted, and the 9-week horizon is advisory rather than enforced.

Persona: fixed seed `farmbench`, `standard`, conventional field, cash available, week 5. Dispatcher probes **not authorized**; runtime **not re-probed**.

## Evidence matrix

| Material claim | Exact source symbol (file:line) | Evidence class |
|---|---|---|
| `hire_contractor` phase `M/A/E` | `src/farmbench/tools/registry/machinery.ts#hire_contractor` :891; `src/farmbench/tools/registry.ts#availableToolsForState` :498-517; `src/farmbench/runner/dispatcher.ts#invokeToolCore` :1014-1035, :1106-1135 | source-verified |
| Nonexistent field → `UNKNOWN_FIELD` | `machinery.ts#hire_contractor` :994-997 | source-verified |
| Acres bounded to field but NOT required to be integer | `machinery.ts` :1001-1009 (only `typeof number`, `> 0`, `<= field.acres`) | source-verified |
| `crewDays = max(1, ceil(acres/10))` | `machinery.ts` :1092 and :1193 | source-verified |
| `bookContractor` rejects non-positive/non-integer crew-days | `src/farmbench/engine/contractor-capacity.ts#bookContractor` :275-277 | source-verified |
| Offered rate cannot buy crew-days | `contractor-capacity.ts#bookContractor` `offeredRateCents` option :270 never read in :274-318 | source-verified |
| Failure path scans 9 weeks via `nextWeekWithCapacity` | `machinery.ts` :303-311; `contractor-capacity.ts#nextWeekWithCapacity` :177-188 | source-verified |
| 0% remaining → `CONTRACTOR_UNAVAILABLE`, non-destructive (state unchanged) | `machinery.ts` :1100-1109, :1201-1211; `contractor-capacity.ts#bookContractor` :312-317 | source-verified |
| Quote floor `ceil(rateCents/10)` and rate ≥ quote | `machinery.ts` :1111-1129 (bookOnly), :1212-1213 (immediate) | source-verified |
| Booked week/field/service/crew-days/locked cost persisted as a `contractor_booking` scheduled item | `machinery.ts` :1130-1164 (item :1149-1159; `dueDay` week, `productId` service, `quantity` crewDays, `supplierId` fieldId, `amountCents` locked cost) | source-verified |
| Booked `acres` NOT persisted on the item | `machinery.ts` :1149-1159 (no `acres` field); Night effect uses `field.acres` in `src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect` :342-345, :390-394 | source-verified |
| `startDay` accepts any day 1..365 (no 9-week cap) | `machinery.ts` :1033-1046 | source-verified |
| Booking id uniqueness loop | `machinery.ts` :1135-1143 | source-verified |
| Design intent: 9-week scan, integer acres, 0% code | `lat.md/machinery-labor.md#Contractor capacity` :43-47; `lat.md/tool-catalog.md` :31-35; `lat.md/tool-domains.md#Work-order tools` :25-29 | committed-artifact |

## Full trace

- **Public tool/action + exact schema.** `hire_contractor`, domain `machinery`, action `hire_contractor`, phase `M/A/E`; generated closed schema per-tool keys include `service`, `operation`, `fieldId`/`field_id`, `acres`, `rate`/`rateCentsPerAcre`, `bookOnly`/`book_only`, `startDay`/`start_day`, `endDay`/`end_day`, `boundaryId`, `grade`, `cancellationPct`/`cancellation_pct` (`input-schema-fallbacks.json#tools.hire_contractor`; `registry.ts#TOOL_REGISTRY` :389-428). No required alternatives (`registry.ts#REQUIRED_TOOL_ARGS` :259-313) — CT-06. **Evidence: source-verified.**
- **Registration/availability predicate.** One entry `machinery.ts#machineryToolEntries` order 72; phase and external-labour filtering at `registry.ts#availableToolsForState` :498-517 and `dispatcher.ts#invokeToolCore` :968-979, :1106-1135. **Evidence: source-verified.**
- **Handler.** `machinery.ts#hire_contractor.invoke` :894-1425. Legacy cash-sink branch :900-952; service validation :953-970; enabling-tool check :971-993; field/acres checks :994-1009; bookOnly branch :1016-1191; immediate branch :1192-1424. **Evidence: source-verified.**
- **Engine mutation.** BookOnly appends one `contractor_booking` item to `state.scheduled` (:1160-1164) and changes no cash now (:1012-1015 comment). Immediate mutates fields/ledger/workOrders/machinery/reputation (stage 2). **Evidence: source-verified.**
- **Scheduler/Night caller.** BookOnly item is charged and converted into a real `till` effect at Night by `coop-system.ts#settleDueContractorBookings` :402-515, reached through `labor-system.ts#runNightDomainPasses` :606-611 on night ticks for both hired and owner-only farms (`labor-system.ts#createLaborSystem` :629-672). The 9-week scan is only a returned hint; there is no auto-rebooking caller. **Evidence: source-verified.**
- **Persisted state + invariants.** `contractor_booking` items live in `state.scheduled`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` checks scheduled-item invariants each tick (`invariants.ts` :443-479 and foundation bounds), and `src/farmbench/engine/finance/obligations-night.ts` :47 lists `contractor_booking` among nightly obligations. `assertWorkOrders` coupling does not apply to `till`. **Evidence: source-verified.**
- **Observation/alert.** `buildObservation` lists booking `id`, `dueDay`, `dueYearIndex`, `amountCents` (`observe-views.ts` :2372-2384). No next-action alert for a due booking; its enabling hint is the `nextAvailableWeek` field returned by the booking rejection (:1107). **Evidence: source-verified.**
- **Ledger/NAV settlement.** BookOnly posts nothing at booking time; at Night `postLedgerEntry` debits `contractor_expense` and credits `cash` once for `amountCents` (`coop-system.ts` :480-492) and sets `finance.cashCents` from the ledger (:493-499). Immediate posts once at :1317-1329. **Evidence: source-verified.**
- **Exact source symbols.** `machinery.ts#hire_contractor#bookedCrewDaysForWeek#contractorContext`, `contractor-capacity.ts#bookContractor#nextWeekWithCapacity#contractorWeekQuote#contractorAdjustedRemainingPct`, `coop-system.ts#settleDueContractorBookings#contractorBookingFieldEffect`, `labor-system.ts#runNightDomainPasses`, `invariants.ts#assertStateInvariants`. **Evidence: source-verified.**

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Partial | Live handler, but schema does not require service/field (CT-06). |
| Reachable | Pass | Field/acres/capacity/funds checked; no hidden caller-forged capacity. |
| Executed | Pass | `bookContractor` and Night settlement are live callers. |
| Effective | Partial | Non-integer acres and unpersisted booked acres undermine exact settlement (CT-16, CT-14). |
| Observable/recoverable | Partial | `CONTRACTOR_UNAVAILABLE` + `nextAvailableWeek` is specific and non-destructive; horizon not enforced (CT-10). |
| Settled/durable | Pass | Booking persists in `scheduled`; ledger posts once at Night. |
| Repeatable/economical | Not verifiable | No authorized fixed-seed season probe. |

Findings: CT-05, CT-06, CT-10, CT-14, CT-16 (see [findings-and-fixes.md](findings-and-fixes.md)).
