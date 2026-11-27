# Stage 3: Custom crews

Trace the fixed-price non-overlapping crew record and compare hire_contractor with startDay/bookOnly for real regional bookings; verify cash, overlap, horizon and executable field work.

**Stage verdict: Partially functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`manage_harvest action=crew` (harvest-logistics.ts:53-89) and `bookCustomCrew` (:117); `hire_contractor`/`cancel_contractor_booking` in machinery.ts:2006/3056.

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | harvest-logistics.ts crew branch; machinery.ts hire_contractor | source-verified | Pass |
| Executed | bookCustomCrew:161-203 posts contractor_expense | source-verified | Pass — cash posted |
| Executed | bookContractor→custom-job-market.ts:158; settleDueContractorBookings→labor-system.ts:702 | source-verified | Pass |
| Effective | bookCustomCrew creates no work order | source-verified | Fail — V33-02 |
| Observable | SLOT_FULL on overlap (:141-148) | source-verified | Pass |
| Settled/durable | immediate vs deferred distinguished | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `manage_harvest action=crew` (M/A/E), `hire_contractor` (M/A/E), `cancel_contractor_booking` (M/A/E)
- **Registration and availability predicate:** `hire_contractor` requires service and field; `manage_harvest crew` requires crewId and window.
- **Handler / dispatcher validation & normalization:** `bookCustomCrew` rejects past/out-of-horizon days and overlaps; posts costCents immediately (harvest-logistics.ts:161-173).
- **Engine mutation:** Crew record stored; no `WorkOrder` created.
- **Scheduler / Night caller:** Contractor scheduled items settle through `settleDueContractorBookings` (labor-system.ts:702).
- **Persisted state and invariants:** Unique bounded crew IDs and windows validated.
- **Observation / alert / recovery:** `SLOT_FULL` and `INSUFFICIENT_FUNDS` specific codes.
- **Ledger / NAV settlement:** Immediate crew charge vs deferred contractor booking separated.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V33-02 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
