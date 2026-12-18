# Stage 11 - Observation and the next enabling tool

Fixed parameters: seed `farmbench-audit-baling-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour **not re-probed**.

## Verdict

**Partial.** `buildObservation` publishes the baling 8-week quote block at runtime, the farm's bookings with week/field/crew-days/locked cost/recorded-only/penalty, the windrow curing and moisture block, and `allowExternalLabor`; alerts name a next action. Two gaps: the declared `Observation` type omits baling (and four other services) so typed consumers cannot read what the producer emits (BAL-11), and the baling alert's next action (`manage_forage`) is not a path the hired crew can operate (BAL-08). An immediate hire emits no observation row at all (BAL-09).

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_observation` | observe, order 0, phase `*` | observe tool lines 321-360 | none | - | - | full observation | - | `src/farmbench/tools/registry/observe.ts#observeToolEntries` | source-verified |
| Reachable | - | seed from dispatcher context | - | - | - | - | - | - | `src/farmbench/runner/dispatcher.ts` line 652 | source-verified |
| Executed | - | - | `buildObservation` | none | - | - | - | - | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Effective | - | - | - | - | - | - | discloses | - | - | source-verified |
| Observable | baling quote | - | - | - | - | - | `contractor.quotes.baling` (runtime) | - | `src/farmbench/engine/observe-views.ts` lines 5726-5730, 5792-5799 | source-verified |
| Observable | booked bale | - | - | - | - | - | `contractor.bookings[]` with `recordedOnly` | - | lines 5431-5505 | source-verified |
| Observable | curing | - | - | - | - | - | `forage.windrows[]` | - | `src/farmbench/engine/observe.ts` lines 568-595 | source-verified |
| Observable | policy | - | - | - | - | - | `allowExternalLabor` | - | line 4376 | source-verified |
| Recoverable | - | - | - | - | - | - | baling alert names manage_forage / get_contractor_market / cancel | - | `src/farmbench/engine/observe-alerts.ts` lines 2921-2975 | source-verified |

## Trace

### 1. What the observation publishes

- **Quotes:** `contractor.quotes` is built in `buildObservationTail` for all nine services through `quoteWeeksFor`, each with 8 weeks of `poolCrewDays`, seeded `bookedCrewDays`, `remainingCapacityPct`, `quotedRateCents`, `availableCrewDays`, `peakWeek` and `nextAvailableWeek` (`observe-views.ts` lines 5506-5807). `baling` is at lines 5726-5730 and 5792-5799. The declared `Observation.contractor.quotes` interface (`observe.ts` lines 3289-3328) lists only `spraying`, `combineHarvest`, `till` and `drill`, so TypeScript callers cannot read `baling` even though the object literal contains it (BAL-11).
- **Booked week and field, locked cost:** each `contractor_booking` projects `id`, `service`, `fieldId`, `weekIndex`, `crewDays`, `ratePerAcre`, `quotedRatePerAcre`, `lockedCostCents`, `recordedOnly`, `cancellationPenaltyCents`, `standStage`, `enablingTool`, `nextEnablingTool`, `remainingCapacityPct`, `enablingApplied` (`observe-views.ts` lines 5431-5505).
- **Swath/curing/moisture:** `Observation.forage.windrows` projects each live windrow with moisture band, quality, status, bale-window estimate and rain risk (`observe.ts` lines 568-595).
- **Recorded-only:** the flag is on each booking row and on the hire result; the baling alert states it in words.
- **External labour:** `allowExternalLabor` (`observe.ts` line 4376).

### 2. Alerts and their next action

- Baling booking alert: "`<id>: bale hire records cost only (...)`; curing/moisture risk stays with you - use manage_forage to cure and bale the windrow, get_contractor_market to rebook, or cancel_contractor_booking to forfeit ... (25%)" with `enablingTool: cancel_contractor_booking` (`observe-alerts.ts` lines 2921-2942).
- `CONTRACTOR_UNAVAILABLE`, `CONTRACTOR_BOOKING_FORFEITED`, `CONTRACTOR_BOOKING_SETTLED` map to `get_contractor_market` (`observe-alerts.ts` lines 4408-4411).
- No alert is emitted for an immediate hire because it leaves no booking (`hire-contractor.ts` lines 714-1316).

The alert's `manage_forage` suggestion is honest about curing risk but not about capability: the crew-days cannot run a `manage_forage` order (Stage 8). Recorded as BAL-08.

### 3. What is missing or wrong in the readout

- Type/producer drift for five services (BAL-11).
- The observation's per-booking `remainingCapacityPct` is computed from that one item's crew-days, not all bookings in the week (`observe-views.ts` lines 5454-5465), so it disagrees with the quote strip that sums every booking (lines 5518-5527). Part of BAL-05.
- No immediate-hire row exists anywhere in the observation (BAL-09).

## Findings

- BAL-11 (Low) - `Observation` type omits baling/plant/hauling/tiling/trucking quote blocks.
- BAL-08 (Medium) - alert's next tool is not a crew-operable path.
- BAL-09 (Medium) - immediate hire invisible to observation.

## Not re-probed

The observation shape is read from the producer. The baling quote key is present in the object literal but was not rendered by a running session.
