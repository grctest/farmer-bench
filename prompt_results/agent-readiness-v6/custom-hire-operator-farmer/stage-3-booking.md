# Stage 3 — Booking

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

sell services through quote_custom_job then accept_custom_job (M/A/E); compare post_custom_offer and record_ancillary_income (M/A/E) as distinct paths; hire_contractor (M/A/E) with startDay/bookOnly and cancel_contractor_booking for locked bookings.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/market-channels.ts#accept_custom_job; src/farmbench/tools/registry/finance.ts#post_custom_offer / #record_ancillary_income; src/farmbench/tools/registry/machinery.ts#hire_contractor / #cancel_contractor_booking` | all entries present with M/A/E phases | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#hire_contractor / #record_ancillary_income` | startDay/bookOnly, rate/units/offFarmHours aliases admitted | source-verified |
| Dispatcher validation | `src/farmbench/tools/registry.ts#withRequiredArgs` | no required alternatives on these entries; broad generated validation | source-verified |
| Handler | `src/farmbench/tools/registry/machinery.ts#hire_contractor` | bookOnly creates contractor_booking item; immediate use creates a work order | source-verified |
| Engine mutation | `src/farmbench/engine/contractor-capacity.ts#bookContractor / #contractorWeekQuote` | capacity quote and locked cost derived from state | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` | defined with Night charge/defer/field effect but has no caller | source-verified |
| Persisted state / invariants | `src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyFromCostCents` | cancel_contractor_booking posts the forfeited penalty | source-verified |
| Observation | `src/farmbench/engine/observe-views.ts#contractor_booking filter` | booking appears in obligations/observation | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS` | booking counted as payable wall entry | source-verified |

## Positive path

accept_custom_job is idempotent per offer id and respects licence and owner-hour gates; post_custom_offer writes a custom_offer application that publishedCustomJobOffers parses; bookOnly bookings carry locked cost and cancellation penalty.

## Negative / guard path

ALREADY_ACCEPTED, LICENCE_REQUIRED, CAPACITY_EXCEEDED, UNKNOWN_NEIGHBOUR and NO_OFFER are specific; a future booking never charges or executes because the Night helper is unwired (V26-01).

## Exact citations

- `src/farmbench/engine/custom-job-market.ts#acceptCustomJob`
- `src/farmbench/tools/registry/finance.ts#post_custom_offer`
- `src/farmbench/tools/registry/machinery.ts#hire_contractor`
- `src/farmbench/engine/contractor-capacity.ts#bookContractor`
- `src/farmbench/engine/coop-system.ts#settleDueContractorBookings`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V26-01 | High | future bookings never settle at Night. |
| V26-03 | Medium | accepted jobs create no field work order. |
