# Stage 3 - Booking (custom jobs and contractor capacity)

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `accept_custom_job`, `hire_contractor`, `cancel_contractor_booking`, `post_custom_offer`, `record_ancillary_income` registered |
| Reachable | Pass - M/A/E, published offer id |
| Executed | Pass (source) |
| Effective | **Partial** - acceptance settles revenue and effects from caller-declared `completed`/`daysLate` (`F26-03`) |
| Observable/recoverable | Pass - `NO_OFFER`, `LICENCE_REQUIRED`, `CAPACITY_EXCEEDED`, `ALREADY_ACCEPTED` |
| Settled/durable | Pass (source) - accepted ids persisted, no double pay |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Accept settles one offer idempotently | `src/farmbench/engine/custom-job-market.ts#acceptCustomJob`; `ALREADY_ACCEPTED` guard | SV |
| Gross uses published rate x units and phase cap | `src/farmbench/engine/ancillary-income.ts#customWorkRevenueCents`, `#cappedAncillaryIncomeCents` | SV |
| Liability uses caller `daysLate` and a 25% failure charge | `src/farmbench/engine/ancillary-income.ts#customWorkLateLiabilityCents`; `acceptCustomJob` input `completed`/`daysLate` | SV |
| Clean completion triggers a field effect and a contractor work order | `src/farmbench/engine/custom-job-market.ts#customJobFieldEffect` (private, called at line 425) | SV |
| Field work completion is applied immediately, bypassing the scheduler | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` called inside `customJobFieldEffect` | SV |
| Contractor booking is capacity-bounded and posts | `src/farmbench/engine/contractor-capacity.ts#bookContractor` | SV |
| Future contractor bookings settle at Night | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings`, called from `src/farmbench/engine/labor-system.ts:550` | SV |
| `quote_custom_job`/`accept_custom_job` have no fallback schema entry | `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (no entry) | SV |

## Trace

- Tools: `accept_custom_job` (markets 78.6, M/A/E); `hire_contractor` (machinery, M/A/E); `cancel_contractor_booking` (machinery, line 1994); `post_custom_offer`/`record_ancillary_income` (finance, lines 2693/2746).
- Availability: offer published; owner hours available; cash not required for acceptance.
- Handler/engine mutation: ledger cash/custom_work and losses; standing; `customJobs` seam; optional field operation completion; contractor booking.
- Scheduler/Night: future contractor bookings via labour-system Night; custom job field effect runs synchronously.
- Persisted state/invariants: `acceptedOfferIds`, `SettledCustomJob[]`; scheduled items.
- Observation: standing and settled job rows.
- Ledger/NAV: net revenue to cash; liability to losses/cash.
- Rejection/recovery: oversized job `CAPACITY_EXCEEDED`; unlicensed `LICENCE_REQUIRED`; duplicate `ALREADY_ACCEPTED`.

## Notes

`record_ancillary_income` is a separate path that refuses custom-work income without a completed machine-bound harvest order (`src/farmbench/tools/registry/finance.ts` via `completedHarvestWorkEvidence`, `NO_WORK_EVIDENCE`), so it is stricter than `accept_custom_job`.
