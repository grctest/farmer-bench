# Findings and fixes — Custom-hire operator (selling field services)

Current-source, source-verified findings. Fixes and regression scenarios are **proposed only**. Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

| ID | Severity | Stage | Grounded finding (source-verified) | Current source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F26-01 | High | 3 Booking; 4 Delivery | `customJobFieldEffect` maps `custom_harvest -> combine_harvest` and `custom_spraying -> spraying`, calls `contractorBookingWorkOrder` (which derives `harvest`/`spray`/`till` from the service), then replaces the order with `const workOrder: WorkOrderState = { ...order, operation: 'till' }`. Every accepted field-service job therefore executes tillage on the neighbour field. | src/farmbench/engine/custom-job-market.ts#customJobFieldEffect; src/farmbench/engine/coop-system.ts#contractorBookingWorkOrder | Remove the `operation: 'till'` override and keep the service-derived operation; add a test-per-service mapping and reject unknown services explicitly. | Accept a `custom_harvest` job with a qualified machine and assert the resulting work order operation is `harvest` and the field effect matches harvest. | Accept a `custom_harvest` job and assert the field is not tilled; assert a spraying job creates a spray effect. |
| F26-02 | Low | 1 Orientation | `quote_custom_job` and `accept_custom_job` have no hand-written `inputSchema` and no dedicated entry in `input-schema-fallbacks.ts`; `offerId`, `hours`, `completed` and `daysLate` validate only because they belong to `COMMON_TOOL_ARG_KEYS`, so a future rename silently narrows the advertised service surface. | src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries; src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS / #fallbackArgKeysFor | Add explicit per-tool fallback entries with the exact aliases for quote_custom_job and accept_custom_job. | Provider call passes a published `offerId` with `hours`/`completed`/`daysLate` and sees them reflected in the result. | Provider call sends an unknown offer id and receives `NO_OFFER` with no cash movement. |

## Resolved since the prior audit (fixed in current source)

None. Both findings were re-verified by direct source reads: `custom-job-market.ts` still contains the `operation: 'till'` override, and no `quote_custom_job`/`accept_custom_job` key exists in the fallback tables.

## Historical / remediated leads (not current findings)

- V26-01 is remediated: `settleDueContractorBookings` is called from `engine/labor-system.ts` Night sequence.
- V26-02 is remediated: `acceptCustomJob` calls the standing helpers through `customJobStanding` and `recordCustomWorkSale`.
- V26-03 is remediated: `customJobFieldEffect` creates a capacity-bound work order (but see F26-01 for the wrong operation).
- V26-04 is remediated: `SettledCustomJob.revenueCents` and result `revenueCents` are both `netCents`.
