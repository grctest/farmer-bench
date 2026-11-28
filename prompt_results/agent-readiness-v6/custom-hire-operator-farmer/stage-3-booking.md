# Stage 3 — Booking

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `quote_custom_job`, `accept_custom_job`, `post_custom_offer`, `record_ancillary_income`, `hire_contractor`, `cancel_contractor_booking` resolve once. | src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries; src/farmbench/tools/registry/finance.ts#financeToolEntries | source-verified | Pass |
| Reachable | Acceptance requires a published offer, owner hours and capacity; bookings require `startDay`/`bookOnly` semantics. | src/farmbench/engine/custom-job-market.ts#customJobOwnerHours; src/farmbench/engine/contractor-capacity.ts#bookContractor | source-verified | Pass |
| Executed | `acceptCustomJob` settles revenue, applies standing and creates a work order; `bookContractor` reserves capacity. | src/farmbench/engine/custom-job-market.ts#acceptCustomJob | source-verified | Pass |
| Effective | Offer terms are neighbour-authored and engine-priced; per-offer idempotency and caps enforced; field-service operation is wrongly hardcoded to `till` (F26-01). | src/farmbench/engine/custom-job-market.ts#customJobFieldEffect | source-verified | Partial |
| Observable / recoverable | Offers/deadlines published; cancellation terms specific; schema aliases rely on common keys (F26-02). | src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS | source-verified | Partial |
| Settled / durable | Revenue posts once; bookings settle/expire in Night; invariants at commit. | src/farmbench/engine/coop-system.ts#settleDueContractorBookings | source-verified | Pass |
| Repeatable / economical | Second job cycle available; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Partially functional: booking and revenue wiring are sound, but the delivered operation is wrong (F26-01) and schema surface is implicit (F26-02).

## Findings touching this stage

- **F26-01 (High)** and **F26-02 (Low)**.

See [findings-and-fixes.md](findings-and-fixes.md).
