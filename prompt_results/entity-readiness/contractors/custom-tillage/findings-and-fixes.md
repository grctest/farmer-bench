# Findings and fixes — custom tillage (`till`)

Ranked by severity: Critical > High > Medium > Low. No Critical finding was
established. All findings are **source-verified** against the 2026-12-28 tree.
No source, test, catalog, configuration or `lat.md` file was modified.

---

## F-01 — High — Published contractor quote diverges from the rate actually charged

**Status:** open in current source
**Evidence class:** source-verified

**Where**
- Charge: `src/farmbench/engine/contractor-capacity.ts#bookContractor` (prices
  from `quote.remainingCapacityPct`, the seeded-only remaining).
- Published quote:
  - `src/farmbench/tools/registry/machinery.ts#contractorMarketView` →
    `publishedRatePerAcreCents(service, quote.baseRateCents, adjusted)` (used by
    `get_machinery_status` and `get_contractor_market`);
  - `src/farmbench/engine/observe-views.ts` (till/spraying/harvesting/etc. quote
    strips and booked `quotedRatePerAcre`);
  - `src/farmbench/tools/registry/foundation.ts#sharedMarketReport`
    (`get_shared_market`);
  - `src/farmbench/tools/registry/advanced-systems.ts` (competitor marketing
    tool's `contractorCapacity`).

**Impact**
`contractorAdjustedRemainingPct` applies both the farm's own bookings and the
reputation factor (`0.8 + score/250`). At a neutral score of 50 with no own
bookings it equals the seeded percentage, so fresh-farm quotes match the charge.
After the first honoured hire (score 52) the published remaining pct is higher
than the seeded pct, so the published quote is *lower* than the rate
`hire_contractor` charges. An agent that offers the published quote gets
`VALIDATION_ERROR` ("offered rate must be a whole cent at or above the quote").
After a cancellation (score 47) the published quote is *higher* than the charge,
so the agent pays less than displayed; with own bookings the published quote is
also inflated. The in-code contract (comment in `bookContractor`) is explicit that
standing changes queue priority, never price, so the published view is the wrong
side of this mismatch.

**Exact fix**
- Publish the seeded quote on every read surface: in
  `machinery.ts#contractorMarketView`, set
  `quotedRateCents = quote.quotedRateCents` (or compute with
  `quote.baseRateCents, quote.remainingCapacityPct`) instead of `adjusted`.
  Apply the same change in `observe-views.ts` (all `contractorWeekQuote` strips
  and the booked `quotedRatePerAcre`), in
  `foundation.ts#sharedMarketReport` and in the
  `advanced-systems.ts` competitor `contractorCapacity` map.
- Keep `remainingCapacityPct`/`availableCrewDays` adjusted (those genuinely carry
  standing priority) and leave `bookContractor` charging the seeded quote.
- Add a shared `publishedContractorRateCents(quote)` helper so the quote value
  cannot drift again.

**Positive regression**
- Raise contractor standing (+2 via an honoured hire), read
  `get_contractor_market` and `get_machinery_status`, then call
  `hire_contractor` with `rateCentsPerAcre` equal to the published quote for the
  same week. Expect `OK`, `data.ratePerAcre === publishedQuote`, and no
  `ignoredArgs`.
- Repeat after a −3 cancellation; expect the same equality.

**Negative regression**
- On a fresh farm (score 50, no bookings) the published quote and `ratePerAcre`
  remain equal (guard against a one-sided change).
- An offer below the published quote is still rejected; an offer above is still
  ignored and echoed in `ignoredArgs`.

---

## F-02 — Medium — Contractor `till` never stamps the prepared-seedbed seam

**Status:** open in current source
**Evidence class:** source-verified

**Where**
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` — the immediate
  `operation === 'till'` branch (≈lines 1400–1431) builds a `syntheticTill`
  without `effectData`.
- `src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect` — the
  `service === 'till'` branch (≈line 1109) calls `contractorBookingWorkOrder`
  with no `effectData`.
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` —
  `seedbedStamp` is created only when `effectData?.kind === 'till_soil'`
  (≈line 1953); with no `till_soil` effect, `depthCm` defaults to 10 but
  `tillEffect` is `undefined`, so `seedbedQuality = 0` and no stamp is written.
- `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor` gates the
  `SEEDEBED_ESTABLISHMENT_BONUS_PCT` (0.08) on same-year `seedbedPrepared`.

**Impact**
Hiring custom tillage does change residue, compaction, organic matter, weed
seedbank, phosphorus stratification, failed-stand state, `plowRequiredNext` and
lime incorporation, but the "seedbed" leg named in the prompt never happens. An
owned till order created with `depthCm`/`passes` (via
`src/farmbench/tools/registry-work-orders.ts#planTillEffect`) gets the seam and
up to +8% establishment; a contractor till can never get it, because
`hire_contractor` exposes no depth/passes argument and the synthetic order carries
no effect data.

**Exact fix**
- In both contractor till branches, build the effect data from a published
  default, e.g. `{ kind: 'till_soil', depthCm: 10, passes: 1 }` (or
  `TILL_SETTINGS_DEFAULTS.workingDepthCm` / a documented shallow-pass default), and
  thread it into `contractorBookingWorkOrder` as `effectData`.
- Optionally accept validated integer `depthCm` (0–20) and `passes` (1–3) on
  `hire_contractor` and pass them through, mirroring `planTillEffect` validation
  and rejecting out-of-band values with `VALIDATION_ERROR`.
- Do not duplicate the effect logic in the contractor path: the one
  `applyFieldOperationCompletion` authority must remain the writer.

**Positive regression**
- Immediate and booked contractor till on a conventional trafficable field:
  after the call/settlement assert `field.seedbedPrepared === true`,
  `field.seedbedYearIndex === clock.yearIndex`, and
  `field.seedbedQuality > 0`.
- Plant the field in the same year and assert the planting completion records the
  seeded establishment factor (> 1) for a prepared seedbed.

**Negative regression**
- A no-till field refused with `TILLAGE_SYSTEM_CONFLICT` leaves
  `seedbedPrepared` false and posts no ledger entry.
- A frozen/untrafficable field or a refused booking leaves no seedbed stamp.

---

## F-03 — Medium — Contractor `till` bypasses the outdoor work-window gate

**Status:** open in current source
**Evidence class:** source-verified

**Where**
- `src/farmbench/engine/work-windows.ts#workWindowGateForOrder` /
  `#workWindowOperationForOrder` (`till` → `'outdoor'`); the owned path applies
  this at `src/farmbench/tools/registry-work-orders.ts:1097` and at dispatch in
  `src/farmbench/engine/scheduler/index.ts#workWindowGateForDispatch`.
- `src/farmbench/tools/work-window-gates.ts#workWindowBlock` only accepts
  `'spray' | 'harvest'` (its doc comment claims it is shared by contractor hires).
- `hire-contractor.ts` calls `workWindowBlock` only for `combine_harvest`; the
  till immediate branch and the Night till settlement
  (`coop-system.ts#contractorBookingFieldEffect`) check trafficability but not
  smoke/lightning.

**Impact**
A paid contractor till can complete on a day with smoke index ≥ 55 or a lightning
window, which the farm's own till work order refuses. This is a weather-safety
compliance gap and a "pay for prohibited work" path.

**Exact fix**
- Extend `workWindowBlock` (or add an `outdoor` variant) to accept `till` and
  consult `assessWorkWindow(..., 'outdoor')`.
- Call it in the immediate `hire_contractor` till branch before any mutation, and
  add the same verdict to `coop-system.ts#settleDueContractorBookings` for a due
  till booking (defer rather than charge when the window is closed, and expose the
  smoke/lightning reason and enabling tool).
- Keep the existing `trafficOverride` semantics: it must not bypass the
  smoke/lightning legs.

**Positive regression**
- With a cached work window whose `smokeIndex >= 55` (or `lightningWindow: true`),
  `hire_contractor { service: 'till' }` returns a closed-window code and leaves
  cash, ledger and field state unchanged.
- A due till booking on such a day is deferred, not settled/charged.

**Negative regression**
- On a neutral day with trafficable soil, the same hire completes and
  `applyFieldOperationCompletion` runs.
- Wrong-phase (`night`) and closed-window cases still keep distinct codes.

---

## F-04 — Medium — Booked crew-days return to the weekly pool on settlement

**Status:** open in current source
**Evidence class:** source-verified

**Where**
- `src/farmbench/tools/registry/machinery/hire-contractor.ts#bookedCrewDaysForWeek`
  sums scheduled `contractor_booking` rows plus the `hire_contractor_crew` and
  `custom_job_crew` markers.
- The immediate path persists `programsState.funds['hire_contractor_crew:<year>:<week>:<service>']`
  (≈line 1483).
- `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` removes the
  scheduled row on settlement but does **not** write the marker.

**Impact**
Once a booked till settles, the farm's own crew-days drop out of the week's
capacity calculation. A second booking in the same week can exceed the physical
pool (for example book 30 crew-days, settle, re-book 30 in the same week).
Immediate hires do not have this leak because their marker persists.

**Exact fix**
- In `settleDueContractorBookings`, on the successful settlement path (after the
  ledger and standing updates), increment
  `programsState.funds['hire_contractor_crew:<year>:<week>:<service>']` by
  `item.quantity` using the item's `dueYearIndex`/`weekIndex` (fall back to
  `Math.floor((item.dueDay - 1) / 7)`), matching the immediate path's key format.
- Reuse one helper for the key so the write and the read cannot diverge.

**Positive regression**
- After a booked till settles, `bookedCrewDaysForWeek` for that week increases by
  the booked crew-days and a second hire in the same week sees the reduced pool
  (and refuses if the physical pool is exhausted).

**Negative regression**
- A settlement in week W does not alter the capacity of week W+1.
- Re-running the same Night state is a no-op (notice guard) and does not double
  the marker.

---

## F-05 — Medium — Contract till trafficability uses raw soil, disagreeing with the tile-aware field readout

**Status:** open in current source
**Evidence class:** source-verified

**Where**
- `src/farmbench/tools/registry/machinery/hire-contractor.ts:350` and
  `src/farmbench/engine/coop-system.ts:1341`
  `if (service === 'till' && !isTrafficable(field.soil))` /
  `if (target !== undefined && !isTrafficable(target.soil))`.
- `src/farmbench/engine/agronomy.ts:1490-1501` sets the daily
  `field.trafficable` using `soilTrafficable = isTrafficable(soil) ||
  (drainage !== undefined && tileReopensField(...))`.
- `src/farmbench/engine/observe-views.ts:3475` publishes `field.trafficable`.

**Impact**
A field with working tile drainage can be published as `trafficable: true` while
`hire_contractor` refuses it with `FIELD_NOT_TRAFFICABLE` (or a booked hire
defers/forfeits it). The gate is stricter than the field's own state and the
observation misleads the agent about why.

**Exact fix**
- Extract one shared predictor (for example
  `fieldTrafficable(field)` in `soil.ts` or `tillage-policy.ts`) that mirrors the
  agronomy rule: `isTrafficable(field.soil)` plus the drainage relief path.
- Use it in `hire-contractor.ts` and `coop-system.ts` (and, for parity, the owned
  work-order creation gate if it should match). Do not create a second threshold.

**Positive regression**
- A tile-drained field whose soil alone is saturated but which
  `tileReopensField` marks trafficable passes the till gate and completes.
- A drainless saturated field is still refused with `FIELD_NOT_TRAFFICABLE`.

**Negative regression**
- A frozen field (temperature < 2°C) is still refused regardless of tile.
- The observation's `trafficable` flag and the gate agree in both cases.

---

## F-06 — Medium — `get_shared_market` own-booking capacity differs from the contractor tools

**Status:** open in current source
**Evidence class:** source-verified

**Where**
- `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` computes the
  `contractorCapacity` block by filtering
  `item.kind === 'contractor_booking'` at a single week and summing `quantity`,
  and the `contractor.weeks` block by matching `item.weekIndex === weekIndex`.
  It ignores `hire_contractor_crew` / `custom_job_crew` markers.
- `src/farmbench/tools/registry/machinery.ts#contractorMarketView` uses
  `bookedCrewDaysForWeek(...)` (spread across multi-week windows and including
  the immediate/custom markers).

**Impact**
After an immediate till hire (or a multi-week window), `get_shared_market`
reports more remaining capacity / a different booked share than
`get_contractor_market`, `get_machinery_status` and observation. The agent gets
two answers for the same question, and may attempt a booking the engine refuses.

**Exact fix**
- Replace the bespoke filters in `foundation.ts#sharedMarketReport` with
  `bookedCrewDaysForWeek(state, service, weekIndex, state.clock.yearIndex)` for
  both the per-service capacity row and the detailed `serviceWeeks` block.

**Positive regression**
- After an immediate till hire, `get_shared_market`, `get_contractor_market` and
  `get_machinery_status` report the same `bookedCrewDays` for the same till week.

**Negative regression**
- On a fresh farm, all surfaces agree (seeded-only booked share).
- A booking in a different week does not perturb the current week's shared-market
  figure.

---

## F-07 — Low — Prompt describes a 9-week scan via `nextWeekWithCapacity`; code/tests implement an 8-week horizon

**Status:** open (documentation/prompt drift; code matches its own docs and tests)
**Evidence class:** source-verified

**Where**
- `src/farmbench/engine/contractor-capacity.ts#bookContractor` builds 8 candidate
  weeks with `nextWeekWithCapacityFor`.
- `hire-contractor.ts` horizon gate: `absoluteWeek > currentAbsoluteWeek + 7`
  (`horizonEndWeek: currentWeek + 8`).
- `lat.md/machinery-labor.md` and the `contractor-quote` / CT-10 tests describe an
  eight-week quote surface and horizon.
- `nextWeekWithCapacity` exists and is used by `observe-views.ts` only for the
  combine-harvest hint.

**Impact**
No runtime defect; an agent or reviewer following the prompt wording will expect a
nine-week lookahead and a `nextWeekWithCapacity` call inside `bookContractor`.
The actual discoverable horizon is eight weeks (current + 7).

**Exact fix**
- Align the prompt/audit wording to "eight-week horizon / current + 7" (matching
  `get_contractor_market`, `get_machinery_status`, `lat.md`, and the horizon readout).
- If a nine-week horizon is truly intended, extend `contractorMarketView`,
  `bookContractor`'s candidate count, the handler horizon gate and the tests
  together — do not change one surface alone.
- Either way, either remove the unused `nextWeekWithCapacity` usage difference or
  document which helper owns which hint.

**Positive regression**
- A booking at `currentWeek + 7` succeeds; at `currentWeek + 8` returns
  `CONTRACTOR_UNAVAILABLE` with `horizonEndWeek === currentWeek + 8`.
- Observation and market read expose the same number of quoted weeks.

**Negative regression**
- The booking horizon matches the advertised quote surface (no off-by-one).

---

## Findings that are not re-reported as open

The task notes flagged two previously open items; current source no longer
supports them, so they are recorded here as **resolved (source-verified)** rather
than as findings:

- **Labels aligned** — `contractor-capacity.ts#CONTRACTOR_SERVICE_LABELS` and the
  `machinery.ts` service list both present `till` as "Custom tillage".
- **Immediate-hire crew drawdown** — the immediate path now persists
  `programsState.funds['hire_contractor_crew:…']` and
  `bookedCrewDaysForWeek` reads it, so an immediate hire reduces the same week's
  published pool. (The *booked*-settlement release in F-04 remains open.)
- **Peak week** — `PEAK_WEEK.till = 5` in `contractor-capacity.ts` and
  `lat.md/machinery-labor.md` now agrees (both say 5 for till).

## Not a defect (notes)

- **No `till` work-order record after booked settlement.** The booked Night path
  calls `applyFieldOperationCompletion` directly; the durable evidence is the
  field state, the `CONTRACTOR_BOOKING_SETTLED` notice and the ledger entry. The
  immediate path appends a complete `till` order. This is an audit-observability
  difference, not a double-charge or missing effect.
- **`contractorRate` RangeError.** Only a direct call at ≤ 0% remaining throws;
  the tool path pre-checks and returns structured `CONTRACTOR_UNAVAILABLE`. No
  harness crash was found.

---

## Implementation status (2026-12-31)

All seven findings are now **Implemented and verified**. Each `Status: open in
current source` line above records the audit-time state; the code and tests below
are the post-fix state.

| ID | Severity | Status | Files / symbols changed | Verification |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/tools/registry/advanced-systems.ts#get_competitors` (contractorCapacity now uses `contractorPriceRateCents`); the other read surfaces already used the same helper (`machinery.ts#contractorMarketView`, `observe-views.ts` till quote strips and booked `quotedRatePerAcre`, `foundation.ts#sharedMarketReport`), and `bookContractor` charges `contractorPriceRateCents` | `CT-18` in `tests/unit/entity-readiness/contractors-custom-tillage.test.ts`: published market/status/observation/competitor quote equals the hired `ratePerAcre` after a ±20 standing change, and below-quote offers still reject |
| F-02 | Medium | Implemented and verified | `src/farmbench/tools/registry/machinery/hire-contractor.ts` (`tillSettingsFromInput`, `depthCm`/`passes`/`depth_cm`/`passCount` schema keys, `till_soil` effectData on the synthetic till, spec persistence); `src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect` (till `till_soil` effectData from the spec); `src/farmbench/engine/state/record-state.ts#ScheduledItemState.contractorSpec` (`depthCm`, `passes`) | `CT-19`: immediate and booked till set `seedbedPrepared`, same-year `seedbedYearIndex`, `seedbedQuality > 0`; `depthCm`/`passes` bounds validated; no-till leaves it false |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/work-window-block.ts#workWindowBlock` accepts `till` and maps it to the `outdoor` assessment; `hire-contractor.ts` immediate till branch calls it before mutation; `coop-system.ts#settleDueContractorBookings` defers a due till booking on a closed window (3-deferral forfeiture cap) | `CT-20`: smoke and lightning refuse with `PRECONDITION_FAILED` / `WORK_WINDOW_CLOSED` and no state change; a due booking defers without charge; an open window completes |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` writes the `hire_contractor_crew` marker for every week of the settled booking window via `accumulateContractorCrewMarker`; `bookedCrewDaysForWeek` reads it | `CT-21` and `tests/contractor-quote.test.ts`: booked crew-days stay drawn after settlement and are removed from the next week |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/tile-drainage.ts#fieldTrafficableForWork` / `#fieldWorkable` (tile-aware authority) used by `hire-contractor.ts` and `coop-system.ts`; observation publishes the same tile-aware flag | `CT-22`: a tile-drained saturated field is workable and completes a hire, while the drainless equivalent refuses `FIELD_NOT_TRAFFICABLE`; frozen stays refused |
| F-06 | Medium | Implemented and verified | `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` computes per-service and per-week capacity through `contractorContext` → `bookedCrewDaysForWeek` | `CT-23`: after an immediate hire, `get_shared_market`, `get_contractor_market` and `get_machinery_status` report the same `bookedCrewDays` |
| F-07 | Low | Implemented and verified | `src/farmbench/tools/registry/machinery/hire-contractor.ts` enforces `absoluteWeek <= currentAbsoluteWeek + 8` and publishes `horizonEndWeek = currentWeek + 9`; `bookContractor` scans 9 candidate weeks over the 8-week quote surface | `CT-10` (till) and `tests/contractor-quote.test.ts` ("the booking horizon scans nine weeks ahead over the eight-week surface") |

### Intentional behaviour changes

- The contractor `till` operation now stamps `seedbedPrepared`/`seedbedQuality`
  through the one `applyFieldOperationCompletion` writer, so a custom-tilled
  field earns the same same-year seedbed establishment factor an owned till pass
  earns.
- `hire_contractor` accepts optional `depthCm` (0 < depth ≤ 20) and `passes`
  (1–3) for `till`; default is `{depthCm: 10, passes: 1}`. Values outside the
  bounds return `VALIDATION_ERROR` without mutating state.
- A `till` hire (immediate or settled) now observes the outdoor work window
  (`SMOKE_RESTRICTED` / `LIGHTNING_WINDOW`), matching the owned `till` path.
- The competitor-marketing surface (`get_competitors`) now publishes the seeded
  pricing-basis rate, matching every other contractor read side.

### Verification commands (see `verification.md` for exact output)

- `bun test tests/unit/entity-readiness/contractors-custom-tillage.test.ts` → 43 pass, 0 fail
- `bun test tests/contractor-quote.test.ts` → 18 pass, 0 fail
- `bunx biome check <touched files>` → 0 errors (4 pre-existing warnings)
- `bunx tsc --noEmit -p tsconfig.till-check.json` → environment-limited (killed after 150s; no diagnostics emitted before kill)
