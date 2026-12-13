# Stage 3 - Booking

Selling services through quote/accept, posting offers, recording ancillary income, and hiring or cancelling contractor capacity. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `quote_custom_job` and `accept_custom_job` (market-channels 78.5/78.6), `post_custom_offer` (finance 2580), `record_ancillary_income` (finance 2633), `hire_contractor`, `cancel_contractor_booking` (machinery 1994) each registered once | registry entries | source-verified | Pass |
| Provider schema | `quote_custom_job`/`accept_custom_job` have no hand-written `inputSchema` and no `TOOL_ARG_KEYS_BY_NAME` entry; they fall back to `COMMON_TOOL_ARG_KEYS`, which includes `offerId` and `id`, so the offer argument is still expressible | `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` (`offerId` at `:1262`), `#fallbackArgKeysFor`; `market-channels.ts:1386-1425` | source-verified | F26-02 (Low); no reachability failure established |
| Offer idempotency | Accepting an already accepted offer returns `ALREADY_ACCEPTED` and does not pay twice | `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` (`:346-353`) | source-verified | Pass |
| Capacity | Owner hours are derived unconditionally (`units x hoursPerUnit + offFarmHours`) and checked against the available hours; an oversized job returns `CAPACITY_EXCEEDED` | `custom-job-market.ts#customJobOwnerHours` (`:354-391`) | source-verified | Pass |
| Licence gate | Licence-required offers need the persisted `custom_work_licence` application (`LICENCE_REQUIRED`) | `custom-job-market.ts:354-363` | source-verified | Pass |
| Cancellation | `cancel_contractor_booking` applies `cancellationPenaltyFromCostCents` (25%) to a locked booking; the observation text names the penalty and rebooking tool | `src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyFromCostCents`; `src/farmbench/engine/observe-alerts.ts:2686-2701` | source-verified | Pass |
| Booking | `bookContractor` derives weekly capacity from the seeded regional market and the contractor score; a refused booking reports remaining capacity | `contractor-capacity.ts#bookContractor`, `#contractorWeekQuote` | source-verified | Pass |
| Immediate vs booked | `hire_contractor` can execute immediately or book a future week (`startDay`/`bookOnly`); a booked item is a `contractor_booking` scheduled item | `src/farmbench/tools/registry/machinery/hire-contractor.ts`; `src/farmbench/engine/coop-system.ts#CONTRACTOR_BOOKING_KIND` | source-verified | Pass |
| Distinct paths | `post_custom_offer` publishes a caller-negotiated offer onto the programs seam (rate/units parsed and bounded), while `record_ancillary_income` records capped ancillary income - they are not the same settlement | `finance.ts:2580,2633`; `src/farmbench/engine/ancillary-income.ts#cappedAncillaryIncomeCents` | source-verified | Pass |
| Rejections | `NO_OFFER`, `LICENCE_REQUIRED`, `CAPACITY_EXCEEDED`, `UNKNOWN_NEIGHBOUR`, insufficient cash are specific and non-destructive | `custom-job-market.ts` | source-verified | Pass |

## Notes

- F26-02 is cosmetic schema debt, not a dead tool: the fallback common key set admits `offerId`.
- Acceptance settles revenue synchronously; it is not proof that field work was executed, which is why the field-effect path is traced separately in stage 4.
