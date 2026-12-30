# Stage 4 — Booking, lead time and capacity

Evidence class for this stage: **source-verified** only.

## Verdict

**Fully functional** (source-verified). Booking validation, integer acres, crew-day derivation, horizon, capacity drawdown, price-floor check and anti-exploit behaviour are all present. The only caveat is a documentation-level mismatch: the prompt calls the scan "9-week" while the implementation is an 8-week horizon (F-06, Low).

## Evidence matrix

| Check | Reality in current source | Basis |
|---|---|---|
| Wrong phase rejected | `hire_contractor.phase = 'M/A/E'` (`hire-contractor.ts:237`); dispatcher `isToolAvailableInPhase` returns `PHASE_NOT_ALLOWED` (`dispatcher.ts:1218-1231`) | source-verified |
| Missing field rejected | `state.fields.find(...)`; returns `UNKNOWN_FIELD` (`hire-contractor.ts:312-315`) | source-verified |
| Energy/enterprise sites rejected | `FIELD_IS_ENERGY_SITE` (`:316-318`); `PRECONDITION_FAILED` with `terminate_land_enterprise` for `plant`/`drill` on an enterprise field (`:319-335`) | source-verified |
| Integer acres | `Number.isSafeInteger(requestedAcres) && > 0` (`:365-372`), else `VALIDATION_ERROR`; over-field returns `CAPACITY_EXCEEDED` (`:381-387`) | source-verified |
| Whole-field acres authoritative | `const acres = field.acres` (`:389`) — a caller cannot under-price | source-verified |
| Future window (`bookOnly`/`startDay`) | requires `startDay` 1..365, rejects same-day (`:414-466`); `endDay` within `startDay..365` (`:467-482`); defaults `startDay + 7` | source-verified |
| `crewDays = max(1, ceil(acres/10))` | `:541` (booked path) and `:831` (immediate path) | source-verified |
| Overlap guard | `WINDOW_OVERLAP` on same service + field + absolute window (`:485-527`) | source-verified |
| Booking limit | `FOUNDATION_BOUNDS.maxContractorTerms` → `BOOKING_LIMIT_EXCEEDED` (`:533-540`) | source-verified |
| Cancellation term cannot be edited | `cancellationPct !== 0.25` → `VALIDATION_ERROR` (`:515-531`) | source-verified |
| Horizon | booking is refused beyond `currentAbsoluteWeek + 7` with `CONTRACTOR_UNAVAILABLE` and `horizonEndWeek = currentWeek + 8` (`:542-582`); 8 weeks, not 9 | source-verified (F-06) |
| Multi-week window capacity in every week | loops all weeks of the window, per-week needed crew-days, refuses `CONTRACTOR_UNAVAILABLE` with `availableCrewDays` (`:593-639`) | source-verified |
| Higher offer creates no capacity | `bookContractor` always checks the seeded/state-derived `availableCrewDays`; `offeredRateCents` is stored only as `offeredRateIgnoredCents` (`contractor-capacity.ts:382-466`); `rateCentsPerAcre` below quote → `VALIDATION_ERROR`; above quote → charged quote and echoed in `ignoredArgs` (`hire-contractor.ts:679-715`) | source-verified |
| Booking persists week/field/acres/service/locked cost | scheduled item carries `id`, `dueDay`, `dueYearIndex`, `productId`, `quantity` (crew-days), `supplierId` (field), `effectKind`, `acres`, `weekIndex`, `ratePerAcreCents`, `amountCents` and a `contractorSpec` (`:744-776`) | source-verified |
| Booking id unique across pruning | high-water scan over `scheduled`, `notices` and `programsState.funds` (`:707-728`) | source-verified |
| Invariant validates bookings | `assertScheduledItems` requires positive safe-int amount/quantity, known service id, existing field, composite year/field/id uniqueness (`invariants-extra.ts:806-849`) | source-verified |
| Capacity drawdown includes prior bookings and immediate hires | `bookedCrewDaysForWeek` sums scheduled bookings on `[startDay,endDay]` per week plus `hire_contractor_crew` and `custom_job_crew` markers (`hire-contractor.ts:111-166`) | source-verified |
| Immediate hire drawdown persists | yes — current source persists `hire_contractor_crew:<year>:<week>:<service>` in `programsState.funds` (`:1483-1503`) and the next quote reads it. The prompt's "immediate hires still never persist crew-day drawdown" caveat is **not** true of current source. | source-verified |

## Trace

- Public tool: `hire_contractor` (`machinery/hire-contractor.ts:234`).
- Validation → `contractorWeekQuote` / `contractorAdjustedRemainingPct` / `contractorAvailableCrewDays` (`contractor-capacity.ts:342-517`).
- Engine mutation: appends `contractor_booking` to `state.scheduled` (no cash, no field effect).
- Night caller: `settleDueContractorBookings` via `runNightDomainPasses` (`labor-system.ts:582-587`) reached from `createLaborSystem` (`systems.ts:272`).
- Persisted state: `scheduled[].contractorSpec`, `amountCents`, `weekIndex`, `acres`, `quantity`.
- Observation: `contractor.bookings[]` (`observe-views.ts:8091-8210`) and `contractor:plant:<id>` alert (`observe-alerts.ts:3306-3344`).

## Notes / residual risk

- `bookContractor` itself does not re-validate `weekIndex >= 0`; it relies on `contractorWeekQuote` → `contractorPoolCrewDays` throwing `RangeError('week index must be a non-negative safe integer')`. The tool derives `weekIndex` from `Math.floor((day-1)/7)`, so this is not reachable from a valid tool call.
- `nextWeekWithCapacity` (the plain helper the prompt names) scans the passed percentage array; the booking path actually uses `nextWeekWithCapacityFor`, which is crew-day-accurate. Both are exported (`contractor-capacity.ts:257`, `:274`).
