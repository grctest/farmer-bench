# Stage 2 — Grain carts (harvest-logistics farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Partially functional.**

Cart assignment persists and surfaces a starvation estimate, but the capacity is caller-authored and starvation never changes throughput — only an alert (V33-01, High).

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `manage_harvest action=cart` (M/A/E) | `registry/harvest-logistics.ts:38` | source-verified |
| Assignment / starvation | `harvest-logistics.ts#assignGrainCart:80-104` | source-verified |
| Starvation consumers | `harvest-logistics.ts#harvestLogisticsAlerts:235`; `invariants-extra.ts:985-987` | source-verified |
| Scheduler capacity | `scheduler/capacity.ts#capacityResourcesForState:193` (no cart read) | source-verified |

## Complete trace

- **Public tool/action & schema:** `cart` action with `orderId`, `cartId`, `cartCapacityBu` (default 250), M/A/E.
- **Registration & availability:** `harvest-logistics.ts#harvestLogisticsToolEntries`.
- **Handler:** `assignGrainCart` validates a positive finite capacity, computes `starvationRisk = clamp(1 - capacity/COMBINE_THROUGHPUT_BU_H)` and persists it.
- **Engine mutation:** cart record persisted; no machine lookup.
- **Scheduler/Night caller:** none — `capacityResourcesForState` does not read cart records.
- **Persisted state/invariants:** bounded risk in `assertHarvestLogisticsState:985-987`.
- **Observation/alert:** starvation alert only; no throughput/yield effect.
- **Ledger/NAV settlement:** none.
- **Exact source symbols:** `harvest-logistics.ts#assignGrainCart/#harvestLogisticsAlerts`, `scheduler/capacity.ts#capacityResourcesForState`.

**Finding:** V33-01 (High) — resolve cart capacity to an owned machine and feed starvation into throughput; otherwise coordination edge is cosmetic.
