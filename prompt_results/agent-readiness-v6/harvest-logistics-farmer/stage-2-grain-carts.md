# Stage 2: Grain carts

Trace the persisted cart assignment and starvation estimate into observations and any production caller; verify capacity is tied to a real machine and duplicates are prevented.

**Stage verdict: Partially functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`manage_harvest action=cart` (harvest-logistics.ts:35-51); `assignGrainCart` (harvest-logistics.ts:80).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | harvest-logistics.ts#manageHarvest cart branch | source-verified | Pass |
| Executed | harvest-logistics.ts#assignGrainCart:80-114 | source-verified | Pass — record persisted |
| Caller-truth integrity | cartCapacityBu caller arg (:38/:84) | source-verified | Fail — V33-01 |
| Effective | starvationRisk consumers | source-verified | Fail — alert/invariant only (V33-01) |
| Observable | harvestLogisticsAlerts→observe-views.ts:2898 | source-verified | Pass |
| Settled/durable | cart record persisted | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `manage_harvest action=cart` (M/A/E) with `orderId`, `cartId`, `cartCapacityBu`
- **Registration and availability predicate:** Requires an existing `orderId`; record cap enforced (harvest-logistics.ts:92-94).
- **Handler / dispatcher validation & normalization:** Caller supplies `cartCapacityBu` (default 250); `assignGrainCart` computes `starvationRisk = 1 - capacity/COMBINE_THROUGHPUT_BU_H` (:95-105).
- **Engine mutation:** Cart record appended to `HarvestLogisticsState`; `costCents: 0`.
- **Scheduler / Night caller:** No scheduler throughput consumer found for cart records.
- **Persisted state and invariants:** Unique bounded cart IDs validated by `assertHarvestLogisticsState`.
- **Observation / alert / recovery:** `harvestLogisticsAlerts` surfaces high-risk carts.
- **Ledger / NAV settlement:** No cash effect.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V33-01 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
