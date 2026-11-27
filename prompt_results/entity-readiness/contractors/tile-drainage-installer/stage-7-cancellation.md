# Stage 7 — Cancellation, penalties, and failure modes

Verdict: **Partially functional** (penalty and standing loss correct; fraction-acre guard and a harness-survivable validation path are missing). Evidence class: **source-verified**.

## Evidence matrix

| Claim | Source symbol / file:line | Evidence class | Result |
|---|---|---|---|
| `CONTRACTOR_CANCELLATION_PCT = 0.25` | `contractor-capacity.ts:71` | source-verified | pass |
| `cancellationPenaltyCents` charges 25% | `contractor-capacity.ts#cancellationPenaltyCents` 343–354 (`353`); `cancellationPenaltyFromCostCents` 359–363 | source-verified | pass |
| Cancelling party standing drops 3 | `machinery.ts#cancel_contractor_booking` 1476–1492 (`-3` at 1490) | source-verified | pass |
| No drainage effect, cash or crew-days minted on cancel | handler removes `scheduled` item (1485–1487) and debits 25% (1459–1475); no field call | source-verified | pass |
| Week-38 exhaustion failure | `contractor-capacity.ts:235–241, 312–317`; handler `machinery.ts:1100–1110, 1201–1210` | source-verified | pass (source-derived) |
| Missing field failure | `machinery.ts:994–997` `UNKNOWN_FIELD` | source-verified | pass |
| Wrong phase failure | phase `M/A/E` `machinery.ts:891`; `registry.ts:498–517`; `dispatcher.ts#invokeToolCore` 881 | source-verified | pass |
| Below-quote rate failure | `machinery.ts:1115–1129` `VALIDATION_ERROR` | source-verified | pass |
| External labour disallowed failure | `dispatcher.ts:966–979` `EXTERNAL_LABOR_DISABLED`; tool hidden via `registry.ts:510–512` | source-verified | pass |
| Storm blowout before completion | blowout only if `tileInstalled === true` (`agronomy-field-weather.ts:128`), so unreachable for a `tiling` hire alone | source-verified | **fail for this entity (`TDI-C1`)** |
| Harness-survivable `RangeError` with rebooking path | `CONTRACTOR_UNAVAILABLE` is a registered code (`tool-codes.ts:184`) and returns `nextAvailableWeek` non-destructively; but fractional acres throw raw `TypeError` → HARNESS_ERROR (`ledger.ts:402`, `tool-codes.ts:667–680`) | source-verified | **partial (`TDI-H1`)** |

## Full trace

- **Public tool/action + exact schema:** `cancel_contractor_booking` (`bookingId`/`booking_id`/`id` in `input-schema-fallbacks.json#tools.cancel_contractor_booking`), `hire_contractor` failure codes, `end_phase`/`sleep` for phase.
- **Registration / availability predicate:** `cancel_contractor_booking` order 72.5, phase M/A/E (`machinery.ts:1428–1435`).
- **Handler:** `machinery.ts:1437–1503`. Guard: booking lookup by `id` + `kind === 'contractor_booking'` (1440–1448); cash check 1452–1458.
- **Engine mutation:** removes booking from `scheduled`, posts 25% penalty, `adjustReputation(COUNTERPARTY.contractor, -3, ...)` (1476–1492).
- **Scheduler/Night caller:** cancellation is synchronous; a cancelled booking is removed before Night settlement (`coop-system.ts:409–414` filter on remaining items).
- **Persisted state + invariants:** `state.scheduled` shrinks; `state.notices` unaffected; `state.finance.cashCents` reduced by penalty; standing seam updated via `reputation.ts#adjustReputation` 119.
- **Observation / alert:** `CONTRACTOR_BOOKING_*` notices at Night (`coop-system.ts:417–511`); `cancel_contractor_booking` returns penalty data. Standing not in `buildObservation` contractor block (`TDI-M2`).
- **Ledger / NAV settlement:** one `contractor_expense`/`cash` posting, amount = round(lockedCost×0.25) (`machinery.ts:1451, 1459–1475`).
- **Exact source symbols:** `contractor-capacity.ts:71, 343–363`; `machinery.ts:891, 994–997, 1100–1110, 1115–1129, 1201–1210, 1428–1503`; `ledger.ts:389–407`; `tool-codes.ts:184, 667–680`; `dispatcher.ts:966–979`.
- **Evidence class:** source-verified; runtime not re-probed.

## Gates

Exposed **pass** · Reachable **pass** · Executed **pass** · Effective **pass** · Observable+recoverable **partial** (`TDI-M2`) · Settled+durable **pass** · Repeatable+economical **partial** (`TDI-H1`, `TDI-C1`).

Findings: `TDI-H1` (High), `TDI-C1` (Critical), `TDI-M2` (Medium).
