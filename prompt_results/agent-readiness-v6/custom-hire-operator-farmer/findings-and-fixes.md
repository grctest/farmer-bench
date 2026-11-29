# Findings and fixes — Custom-hire operator (selling field services)

Current-source findings re-derived by direct reads. Fixes and regression scenarios are **proposed only**. Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

## Open findings

| ID | Severity | Stage | Grounded finding (source-verified) | Current source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F26-02 | Low | 1 Orientation | `quote_custom_job` and `accept_custom_job` have no hand-written `inputSchema` and no dedicated entry in `input-schema-fallbacks.ts`; `offerId`, `hours`, `completed` and `daysLate` validate only because they belong to `COMMON_TOOL_ARG_KEYS`, so a future rename silently narrows the advertised service surface. | src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries; src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS / #fallbackArgKeysFor | Add explicit per-tool fallback entries with the exact aliases for `quote_custom_job` and `accept_custom_job`. | Provider call passes a published `offerId` with `hours`/`completed`/`daysLate` and sees them reflected in the result. | Provider call sends an unknown offer id and receives `NO_OFFER` with no cash movement. |

## Resolved since the prior audit (no longer reproduce)

- **F26-01 (was High) — FIXED (source-verified).** `custom-job-market.ts#customJobFieldEffect` previously built the order then replaced it with `{ ...order, operation: 'till' }`. Current source reads `const workOrder: WorkOrderState = order;`, so `custom_harvest -> combine_harvest` and `custom_spraying -> spraying` survive into `contractorBookingWorkOrder` and `applyFieldOperationCompletion`. The High defect no longer reproduces.

## Historical / remediated leads (not current findings)

- V26-01 remediated: `settleDueContractorBookings` is called from `engine/labor-system.ts` Night sequence.
- V26-02 remediated: `acceptCustomJob` calls standing helpers through `customJobStanding` and `recordCustomWorkSale`.
- V26-03 remediated: `customJobFieldEffect` creates a capacity-bound work order (now with the correct service-derived operation).
- V26-04 remediated: `SettledCustomJob.revenueCents` and result `revenueCents` are both `netCents`.
