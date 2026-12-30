# Findings and fixes — custom trucking

All findings are `source-verified` against the current tree on 2026-12-28.
No `runtime-probed` findings. Resolved prior items are listed separately at the
end and are not re-reported as open.

## Summary

| ID | Severity | Title | Status |
|---|---|---|---|
| F-01 | Low | Booking scan is 8 weeks, prompt says 9 via `nextWeekWithCapacity` | Open (prompt/doc drift) |
| F-02 | Medium | `hire_contractor` bills full `field.acres` for a smaller requested acreage, including recorded-only `trucking` | Open |
| F-03 | Low | No trucking-specific observation alert (next-tool hint exists only in booking row) | Open |
| F-04 | Low | `Observation.contractor.quotes` type omits `trucking` (and hauling/tiling/baling) | Open |
| F-05 | Low | `ScheduledItemState.contractorSpec` type omits `startDay` | Open |
| F-06 | Low | Immediate trucking hire requires a `lotId` + `bushels` that are never consumed; message says "to move" | Open |

No Critical or High findings.

---

## F-02 (Medium) — full-field billing for a smaller trucking request

**What:** In `src/farmbench/tools/registry/machinery/hire-contractor.ts`,
the handler validates `requestedAcres` against `field.acres`, then sets
`const acres = field.acres;` and uses that for pricing, `crewDays`, and the
persisted `contractorSpec.acres`. A caller asking for 10 acres of a 100-acre
field is charged `quotedRate * 100`, not `* 10`, with no `ignoredArgs` entry.

**Why it matters:** For recorded-only `trucking` the whole-field rule is not
implied by the service (the agent may want a specific portion of the field
handled). The response does report the effective `acres`, but silently
ignoring the requested area is hidden economics and agent friction.

**Exact fix:** In `hireContractorToolEntry.tool.invoke`, keep the harvest/spray
whole-field rule, but for `RECORDED_ONLY_CONTRACTOR_SERVICES` (or at least
`trucking`/`hauling`) price and persist `requestedAcres`:
```ts
const effectiveAcres =
  RECORDED_ONLY_CONTRACTOR_SERVICES.has(service)
    ? requestedAcres
    : field.acres;
```
and echo `acresRequested` when it differs. If whole-field is truly intended for
trucking, then at minimum add `ignoredArgs: { acres: requestedAcres }` and a
reason string so the override is visible.

**Positive regression scenario:** On a 100-acre field at a week with 100%
capacity, `hire_contractor({service:'trucking', fieldId, acres: 10,
startDay: 5, bookOnly: true})` returns OK with `crewDays === 1` and
`lockedCostCents === quotedRatePerAcre * 10`.
**Negative regression scenario:** `acres: 101` returns `CAPACITY_EXCEEDED`
with no new scheduled item; `acres: 10.5` returns `VALIDATION_ERROR` with
`field: 'acres'`.

---

## F-01 (Low) — scan horizon mismatch

**What:** The prompt and some prose describe a "9-week-ahead booking scan
through `nextWeekWithCapacity`". Current source implements an 8-week horizon:
`bookContractor` builds `candidateQuotes` of length 8, uses
`nextWeekWithCapacityFor`, `nextAvailableWeekForService` loops `offset < 8`,
the booking horizon guard is `currentAbsoluteWeek + 7`, and the quote surface
is `weekCount = 8` in `contractorMarketView` and `quoteWeeksFor`.

**Why it matters:** No runtime defect; the 8-week surface is internally
consistent. It is a prompt/documentation premise drift.

**Exact fix:** Either (a) update the prompt/docs to "8-week scan", or (b) if
9-week horizon is a real requirement, change the scan length and `+7` guard in
`hire-contractor.ts` and `contractor-capacity.ts` to 9 and add a 9th quote week.

**Positive regression scenario:** A request for `currentWeek + 7` is accepted
when capacity exists; `currentWeek + 8` returns `CONTRACTOR_UNAVAILABLE` with
`horizonEndWeek`.
**Negative regression scenario:** No request can create a booking at
`currentWeek + 8` (or beyond) by any argument.

---

## F-03 (Low) — no trucking alert

**What:** `src/farmbench/engine/observe-alerts.ts#contractorBookingAlerts`
handles `baling`, `plant`/`drill` and `combine_harvest`; `tillBookingAlerts`
handles `till`. No alert exists for `trucking` (or `hauling`/`spraying`), so a
pending trucking booking does not surface in the alert list with its
`haul_load` / `cancel_contractor_booking` next action. The data is still in
`observation.contractor.bookings` (with `recordedOnly` and `nextEnablingTool`)
and in `scheduledDeadline`.

**Exact fix:** Add a trucking branch to `contractorBookingAlerts`:
```ts
const truckAlerts = state.scheduled
  .filter((item) => item.kind === 'contractor_booking' && item.productId === 'trucking')
  .map((item) => domainAlert(
    `contractor:trucking:${item.id}`,
    `${item.id}: trucking booking on ${item.supplierId ?? ''} (week ${item.weekIndex ?? ''}) is recorded-only (${item.amountCents ?? 0}c); deliver via haul_load or cancel_contractor_booking to forfeit ${penaltyCents}c (25%)`,
    'haul_load',
  ));
```

**Positive regression scenario:** Booking trucking produces an alert whose
enabling tool is `haul_load` and whose text names the 25% cancellation penalty.
**Negative regression scenario:** After settlement or cancellation the alert is
no longer present.

---

## F-04 (Low) — observation `quotes` type drift

**What:** `Observation.contractor.quotes` in
`src/farmbench/engine/observe.ts` declares only `spraying`, `combineHarvest`,
`till` and `drill`, while `observe-views.ts` emits `hauling`, `tiling`,
`baling` and `trucking` keys as well.

**Exact fix:** Extend the interface with the four missing quote shapes (or a
generic `Record<string, ContractorQuoteStrip>`).

**Positive regression scenario:** A typed consumer reads
`observation.contractor.quotes.trucking.weeks[0].remainingCapacityPct`
without a cast.
**Negative regression scenario:** Existing standard-run observation hashes are
unchanged (type-only edit).

---

## F-05 (Low) — `contractorSpec` type drift

**What:** `ScheduledItemState.contractorSpec` in
`src/farmbench/engine/state/record-state.ts` omits `startDay`, but
`hire-contractor.ts` persists `startDay` in the spec and `observe-views.ts`
reads it through a cast.

**Exact fix:** Add `readonly startDay: number;` (or optional) to the
`contractorSpec` type.

**Positive regression scenario:** `spec.startDay` is a typed number available
without `as unknown as`.
**Negative regression scenario:** Legacy items without `startDay` remain
type-compatible if the field is optional.

---

## F-06 (Low) — misleading immediate-trucking lot requirement

**What:** The immediate (no `startDay`) trucking branch requires a real
`lotId` and positive `bushels` (`ENABLING_TOOL_REQUIRED` / `UNKNOWN_LOT` /
`VALIDATION_ERROR`) even though the hire moves no grain and only echoes
`recordedLotId`/`recordedBushels`. The message says "contractor hauling needs
a booked grain lot (lotId) and bushels to move", which implies movement.

**Exact fix:** For `recordedOnly` trucking, either (a) drop the lot/bushels
requirement (the service is recorded-only), or (b) rename the message to
"recorded reference lot/bushels (not moved); use haul_load to deliver". Keep
the real delivery gates on the separate `haul_load` path.

**Positive regression scenario:** Booking trucking with a valid lot/bushels
returns OK with `recordedOnly: true`, `nextEnablingTool: 'haul_load'`, and no
inventory change.
**Negative regression scenario:** No inventory lot quantity changes after the
booking or after settlement.

---

## Resolved prior caveats (not open)

Verified in current source and **not** re-reported:

- **C-01 resolved:** `get_machinery_status` publishes `row.weeks` and
  `nextAvailableWeek` (`machinery.ts`, `contractorMarketView`).
- **H-01 / C-05 resolved:** the `externalLaborAllowed` gate and Night
  cash-affordability deferral/forfeiture are live (`registry.ts`,
  `dispatcher.ts`, `coop-system.ts`).
- **C-03 resolved:** the hire hint uses per-candidate capacity context.
- **Distance/fuel double-charge resolved:** immediate trucking returns
  `distanceChargeCount: 1` and `fuelCents: 0`.
- **Immediate crew-day drawdown persistence:** the immediate branch persists
  `programsState.funds['hire_contractor_crew:<year>:<week>:<service>']`, read
  back by `bookedCrewDaysForWeek`; not a live gap in this tree.
- **Next-week hint above physical pool cap at trusted standing:**
  `contractorAvailableCrewDays` caps at the physically free crew-days and is
  used by `nextWeekWithCapacityFor`, the market view and the observation
  quotes; not a live gap in this tree.
