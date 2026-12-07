# Stage 3 — Booking

Tools: `quote_custom_job`, `accept_custom_job`, `post_custom_offer`, `record_ancillary_income`, `hire_contractor` (with `startDay`/`bookOnly`), `cancel_contractor_booking`. Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | All booking tools registered | source-verified | `src/farmbench/tools/registry/market-channels.ts:1273,1289`; `finance.ts:2330,2383`; `machinery/hire-contractor.ts:193`; `machinery.ts:1955` |
| Reachable | Custom job requires a published offer; hire requires capacity/cash | source-verified | `custom-job-market.ts#publishedCustomJobOffers`; `contractor-capacity.ts#contractorWeekQuote:311` |
| Executed | `acceptCustomJob` mutates job state and ledger; `bookContractor` books capacity | source-verified | `custom-job-market.ts#acceptCustomJob:329`; `contractor-capacity.ts#bookContractor:354` |
| Effective | Owner-hour conflict is unconditional; per-offer idempotency | source-verified | `custom-job-market.ts:209-215,347-391` |
| Observable/recoverable | `NO_OFFER`, `ALREADY_ACCEPTED`, `CAPACITY_EXCEEDED`, `LICENCE_REQUIRED` returned with data | source-verified | `custom-job-market.ts:342-391` |
| Settled/durable | Revenue/liability posted; accepted ids persisted | source-verified | `custom-job-market.ts:432-526` |
| Repeatable/economical | Accepted offer cannot pay twice; second offer possible | source-verified / not re-probed | `custom-job-market.ts:347-353` |

## Trace

- **Tool/schema:** `accept_custom_job` (offerId, optional `hours`, `completed`, `daysLate`); `hire_contractor` (service, week/startDay, bookOnly); `cancel_contractor_booking`.
- **Registration/availability:** `M/A/E`; hire gated by `externalLaborAllowed`.
- **Handler:** `market-channels.ts:1295-1309` forwards caller fields into `acceptCustomJob`.
- **Engine mutation:** custom job accepted, ledger posted, optional field-effect work order created.
- **Scheduler/Night caller:** contractor bookings settle via `coop-system.ts#settleDueContractorBookings:963`; custom-job work order via scheduler.
- **Persisted state/invariants:** `acceptedOfferIds`, `settled` records.
- **Observation/alert:** contractor booking notices with `cancel_contractor_booking`/`hire_contractor`.
- **Ledger/NAV:** cash/custom_work and losses/cash entries.
- **Source symbol:** `src/farmbench/engine/custom-job-market.ts#acceptCustomJob`, `src/farmbench/engine/contractor-capacity.ts#bookContractor`.

## Defects

- **F26-03 (High):** caller-supplied `completed`/`daysLate` drive both settlement and standing. See findings.
- **F26-04 (Medium):** published offer deadlines slide forward each day. See findings.
- **F26-02 (Low):** `quote_custom_job`/`accept_custom_job` have no hand-written schema or fallback entry.

## Verdict

**Partially functional.** Booking is exposed, reachable and idempotent per offer, but the terms of completion are caller-declared.
