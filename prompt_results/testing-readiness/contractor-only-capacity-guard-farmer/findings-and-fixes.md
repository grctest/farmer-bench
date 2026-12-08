# Findings and fixes (contractor-only capacity-guard)

Ranked by severity. Evidence classes are labelled; no runtime probe was
performed.

---

## F-09-01 - Medium - Contractor crew-days are absent from the capacity view

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`,
  `#phaseCapacity`, `#schedulableCrewSlots`; doc claim in
  `lat.md/machinery-labor.md#Contractor capacity`.
- **Why:** `capacityResourcesForState` derives crew from `1 + employed` hands
  and machines from the owned fleet only (`capacity.ts:326-389`). No
  contractor booking or crew-day enters `PhaseCapacity`. `get_action_capacity`
  therefore reports zero schedulable machine/crew slots for a zero-machine
  farm even though the contractor path can do the work. The documented intent
  ("See scheduler#Capacity for how the resulting crew days are consumed") is
  not met.
- **Exact fix:** either (a) add a contractor term to `CapacityResources`
  derived from `state.scheduled` contractor bookings for the current week and
  fold it into `phaseCapacity`/`schedulableCrewSlots`, or (b) correct
  `lat.md/machinery-labor.md#Contractor capacity` to state that contractor
  work is executed by the tool outside the scheduler. Prefer (b) plus a
  `get_action_capacity` field that publishes booked contractor crew-days so
  the agent's capacity readout matches the path it uses.
- **Positive regression:** a zero-machine farm with a booked spraying window
  sees the booked crew-days in `get_action_capacity` (or the doc no longer
  claims scheduler consumption).
- **Negative regression:** an owned-fleet farm's capacity numbers are
  unchanged when no contractor booking exists.
- **Corrected (enhancement pass):** the core claim stands - `capacityResourcesForState`
  derives crew from `1 + employed` and machines from the owned fleet only
  (`capacity.ts:326-389`, crew `:372`, machines `:374-377`), with no contractor
  term in `phaseCapacity` (`:432-478`), and `lat.md/machinery-labor.md:81`
  still says "See [[scheduler#Capacity]] for how the resulting crew days are
  consumed". But the claim that `get_action_capacity` reports *zero*
  machine/crew slots on a zero-machine farm is wrong: when
  `state.machinery.machines.length === 0` the function falls back to
  `base.machines` (`DEFAULT_CAPACITY_RESOURCES.machines = 1`, `:78-82`,
  `:374-377`), and crew is at least the owner (`1 + 0`). `lat.md/scheduler.md:49`
  calls that default "never a phantom slot", which conflicts with this
  fallback; the capacity readout therefore over-reports machines rather than
  under-reporting them. (source-verified)

---

## F-09-02 - Medium - Immediate contractor hires do not persist a capacity drawdown

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/machinery/hire-contractor.ts`
  (immediate path `:699-1187`), `bookedCrewDaysForWeek` (`:105-132`),
  `contractorContext` (`:135-144`).
- **Why:** the immediate path calls `bookContractor` (pure) and then writes
  only a completed work order; it never appends a `contractor_booking`.
  `contractorContext` reads booked crew-days solely from
  `state.scheduled` bookings. Repeated immediate hires in the same week are
  therefore each checked against the same remaining pool, so the regional
  pool is never actually depleted by immediate use.
- **Exact fix:** after a successful immediate booking, persist a consumed
  crew-day record (e.g. a settled `contractor_booking` with
  `effectKind: 'consumed'`, or a dedicated `contractorDrawdown` seam) that
  `bookedCrewDaysForWeek` counts, and exclude it from settlement. Keep it
  once-keyed by work-order id.
- **Positive regression:** two immediate combine hires of the same service in
  one week see the second quote priced against the reduced pool.
- **Negative regression:** a single immediate hire's price equals the
  pre-change quote; no booking appears in `get_pending_inputs`.
- **Re-verified:** still true. The immediate path calls `bookContractor` (`hire-contractor.ts:701-710`) and writes only a completed work order with a ledger posting (`:1085-1150`); it never appends a `contractor_booking`. `bookedCrewDaysForWeek` reads `state.scheduled` only (`:105-132`) and `contractorContext` uses it (`:135-144`). (source-verified)
- **Improved fix:** a `contractor_booking` with `effectKind: 'consumed'` is a poor carrier - `bookedCrewDaysForWeek` would count it, but `settleDueContractorBookings` also scans `contractor_booking` items and `bookedCrewDaysForWeek` splits quantity across the item's week span (`hire-contractor.ts:117-131`), so the consumed marker could be settled, forfeited or re-split. Prefer a dedicated, once-keyed drawdown seam (for example `extendedSystems.contractorDrawdown: Record<workOrderId, {service, weekIndex, crewDays}>`) that `contractorContext` adds to `bookedCrewDays` and settlement never reads. The same seam should be wired into `src/farmbench/engine/custom-job-market.ts:158-165`, which also calls `bookContractor` with no drawdown context (same root cause, different consumer). This does not collide with F-09-01's option (a): that fix would fold booked crew-days into scheduler capacity, while this one only makes the pool drawdown persist.

---

## F-09-03 - Medium - Several field operations have no contractor path

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_IDS`
  (`:32-42`), `hire-contractor.ts:222-239`.
- **Why:** contractor services cover harvest, spray, till, tiling, plant,
  drill, baling, hauling, trucking. There is no contractor service for
  fertilize, irrigate, weed, mulch, roll or stone-pick. A farm that owns no
  machinery cannot perform these operations at all, even when contractor
  capacity exists - a genuine dead end for a contractor-only strategy.
- **Exact fix:** if the strategy is meant to be viable, add contractor
  services (or a generic `custom_work` service) mapped to those operations and
  route them through the existing field-operation completion. Otherwise
  document in `lat.md/machinery-labor.md#Contractor capacity` that
  fertilizer/irrigation/weed/mulch/roll/stone-pick require owned equipment.
- **Positive regression:** a zero-machine farm can fertilize a field via the
  documented contractor path (or the doc states it cannot).
- **Negative regression:** existing contractor services are unchanged.
- **Re-verified:** still true. `CONTRACTOR_SERVICE_IDS` (`contractor-capacity.ts:32-42`) and the handler's `validServices` (`hire-contractor.ts:222-239`) hold exactly the nine services; no fertilize, irrigate, weed, mulch, roll or stone-pick service exists. (source-verified)

---

## F-09-04 - Medium - Immediate contractor harvest can charge without applying the harvest effect

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/machinery/hire-contractor.ts`
  (`:851-980`).
- **Why:** the harvest branch applies `applyCropWorkOrderCompletion` only when
  `context.catalog.crops` is defined. If the catalog is absent, `harvestApplied`
  stays false, `effectNote` is `recorded`, yet the handler still posts
  `costCents` and appends a completed harvest work order. A mature crop can be
  charged the full contractor rate with no crop effect.
- **Exact fix:** in the harvest branch, refuse with
  `ENABLING_TOOL_REQUIRED`/`VALIDATION_ERROR` when `crops` is undefined (or
  require a catalog before charging), and only post the ledger debit when the
  effect actually applied.
- **Positive regression:** a harvest hire with no catalog returns a refusal
  and posts no cash.
- **Negative regression:** a harvest hire with a catalog behaves exactly as
  today (charge plus harvest).
- **Re-verified:** still true. The harvest effect runs only under `context?.catalog?.crops !== undefined` (`hire-contractor.ts:851-980`); the ledger posting (`:1085-1097`) and the completed order (`:1106-1145`) run regardless, leaving `effect: 'recorded'` when the catalog is absent. (source-verified)

---

## F-09-05 - Low - `bookContractor` accepts an unused `acres` option

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/contractor-capacity.ts#bookContractor`
  (`:354-365`, `acres` in options, never read).
- **Why:** `acres` is passed by `hire-contractor.ts:541` but never used inside
  `bookContractor`; it can mislead a caller into thinking pricing scales with
  acres inside the capacity model (it is actually applied by the tool as
  `ratePerAcre * acres`).
- **Exact fix:** remove `acres` from the `bookContractor` options type and the
  call site, or use it in the returned booking for clarity.
- **Positive regression:** type-checks with the parameter removed.
- **Negative regression:** quotes and bookings are unchanged.
- **Re-verified:** still true. `acres?: number` is declared at `contractor-capacity.ts:363`, passed at `hire-contractor.ts:541`, and never read inside `bookContractor` (`:354-431`). (source-verified)

---

## F-09-06 - Low - `applyContractorBookings` is pure, not a posting

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/contractor-capacity.ts#applyContractorBookings`
  (`:479-491`).
- **Why:** the function name and the prompt's phrasing suggest it posts
  bookings, but it only returns an adjusted remaining percentage. Actual
  posting is in `coop-system.ts#settleDueContractorBookings`. This is a naming
  clarity issue, not a defect.
- **Exact fix:** rename to `remainingPctAfterBookings` (or add a doc sentence
  stating it is pure), keeping the old name as a deprecated alias.
- **Positive regression:** callers compile with the clarified name.
- **Negative regression:** adjusted percentage values are identical.
- **Re-verified:** still true. `applyContractorBookings` (`contractor-capacity.ts:479-491`) only returns a remaining percentage; `lat.md/machinery-labor.md:77` still says it "posts the bookings". (source-verified)
- **Improved fix:** also correct `lat.md/machinery-labor.md:77`, which currently says `applyContractorBookings` "posts the bookings" - the same naming defect propagated into the design doc. Keep the old export as a deprecated alias so the public barrels do not break.

---

Nothing above is Critical or High: the core contractor loop (quote, book,
cancel, settle, reputation) is implemented and wired.

## New findings (enhancement pass)

## NEW-01 - Low - Night-expiry forfeiture is silently forgiven when cash is short

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/coop-system.ts#settleBookingForfeiture`
  (`:578-636`), expiry path `:987-1011`.
- **Why:** `settleBookingForfeiture` posts the 25% penalty only when
  `state.finance.cashCents >= penaltyCents` (`:587-602`); otherwise it removes
  the booking and docks standing with no ledger entry and no payable. The
  explicit `cancel_contractor_booking` tool is guarded (`machinery.ts:1976-1982`
  returns `INSUFFICIENT_FUNDS`), but a booking that expires at Night while the
  farm is cash-poor loses its penalty entirely. That is the cash-capped-fine
  pattern: the penalty is truncated instead of accrued.
- **Exact fix:** when unaffordable, post the unpaid remainder to
  `accounts_payable` (or a contractor payable) in the same transaction, or
  refuse to expire the booking until it can be settled; keep the standing hit.
- **Positive regression:** zero cash + expiring booking leaves cash at zero and
  a payable equal to the 25% penalty; with cash, the payable is zero.
- **Negative regression:** an affordable expiry posts exactly the same penalty
  as today and removes the booking once.

## Enhancement pass summary

- Confirmed: F-09-02, F-09-03, F-09-04, F-09-05, F-09-06.
- Corrected: F-09-01 (the "zero slots" claim; the core capacity finding
  stands).
- Invalidated: none.
- New: NEW-01 (Low).
- Evidence classes: all source-verified; runtime not re-probed (seed 42,
  current ruleset, "standard diversified farm", 365 days).
- Cross-report interaction: F-09-02's improved fix must also cover
  `custom-job-market.ts`; F-09-06's fix touches `lat.md/machinery-labor.md:77`.
