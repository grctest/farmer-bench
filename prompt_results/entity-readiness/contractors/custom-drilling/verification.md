# Verification - custom drilling (`drill`)

## Method

Source-only audit of the current tree (`/workspace/farmer-bench`). No app, dispatcher, test suite, check chain or model provider was run. Fixed setup for any future probe: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Semantic `lat search` was unavailable; navigation used direct reads.

## Verified in this session (source-verified)

- `src/farmbench/engine/contractor-capacity.ts`: `ContractorService`, `CONTRACTOR_SERVICE_IDS`, `CONTRACTOR_SERVICE_LABELS`, `BASE_RATE_CENTS` (2,800 for drill), `PEAK_WEEK` (6), `SEASON_SPREAD_WEEKS` (3), `BASE_POOL_CREW_DAYS` (20), `CONTRACTOR_CANCELLATION_PCT` (0.25), `contractorPoolCrewDays`, `contractorBookedShare`, `contractorRemainingCapacityPct`, `contractorQuotedRateCents`, `nextWeekWithCapacity`, `nextWeekWithCapacityFor`, `contractorWeekQuote`, `bookContractor`, `cancellationPenaltyCents`, `reputationAdjustedContractorCapacityPct`.
- `src/farmbench/engine/commercial-helpers.ts`: `CONTRACTOR_RATE_CEILING_MULTIPLE` (2.5), `contractorRate` (quadratic share curve, 10c rounding, 7,000c ceiling for drill).
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`: `hireContractorToolEntry`, immediate-use rejection, 8-week horizon, written-window booking, locked cost, offered-rate handling, booking item/spec.
- `src/farmbench/tools/registry/machinery.ts`: `get_machinery_status`, `get_contractor_market`, `cancel_contractor_booking`, `CONTRACTOR_SERVICES`/labels.
- `src/farmbench/tools/registry-work-order-planting.ts`: `contractorBookingForPlanting`, booking gate, seed gate, soil/frost gates, effect data, seed consumption.
- `src/farmbench/tools/registry-work-order-zones.ts` and `src/farmbench/tools/registry-work-order-activation.ts`: activation and binding of plant orders.
- `src/farmbench/engine/scheduler/index.ts`: machine/operator requirement for queued planting.
- `src/farmbench/engine/coop-system.ts`: `boundPlantApplication`, `contractorBookingFieldEffect`, `deferAwaitingEnablement`, `settleDueContractorBookings`, `settleBookingForfeiture`.
- `src/farmbench/engine/labor-system.ts`: Night caller at 563.
- `src/farmbench/engine/observe-views.ts` and `observe-alerts.ts`: contractor observation block and notice-to-tool map.
- `src/farmbench/tools/registry/foundation.ts` and `advanced-systems.ts`: shared market view and published service list.
- `src/farmbench/tools/registry.ts` and `src/farmbench/runner/dispatcher.ts`: external-labour gating.
- `src/farmbench/engine/reputation.ts` and `labour-management.ts`: contractor standing and external-labour policy.
- `lat.md/machinery-labor.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/crop-operations.md`, `lat.md/scheduler.md`.

## Not verified

- Any runtime dispatch, seeded run or economic outcome.
- Profitability of the 2,800-7,000c/acre charge against a realized stand.
- Whether the scheduler completes a given plant order inside a booking window in a real run.
- Exact NAV deltas (source-derived only).

## Environment

- Workspace `/workspace/farmer-bench` readable throughout; no EIO was encountered on the paths read.
- Only files under `prompt_results/entity-readiness/contractors/custom-drilling/` were written.

## Evidence classes

source-verified: all findings and stage claims above. committed-artifact: `lat.md/*` design statements. runtime-probed: none. historical: prior-run PL-N1 note (re-checked in source, now resolved).
