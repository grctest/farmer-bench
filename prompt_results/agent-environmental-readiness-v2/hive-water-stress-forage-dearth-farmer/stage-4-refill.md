# Stage 4 - Refill

Does the water action restore the reserve once with a real cost, and can it be repeated under a unique id?

**Verdict: Partially functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `manage_bees action=water` with `quantityL`. |
| Reachable | Yes | Registered through the livestock `manage_bees` tool. |
| Executed | Source-verified | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:433-552`. |
| Effective | Yes | Reserve increases up to the 300 L tank cap. |
| Observable/recoverable | Yes | The result reports `newWaterL`, cost, idempotency key and ledger posting. |
| Settled/durable | Yes | Utilities/cash ledger entry plus persisted `waterL`. |
| Repeatable/economical | Partial | Unique action ids repeat; the chore gate is dead and overfill can be overcharged. |

## Per-stage trace

- **Tool/schema:** `manage_bees` action `water`, arguments `colonyId`, `quantityL`, optional `actionId`/`idempotencyKey`.
- **Registration/availability:** `manage_bees` routes `water` to `manageBeesWater` (`src/farmbench/tools/livestock/registry-livestock-bees.ts:210`). `water` is a direct-charge chore (`src/farmbench/tools/livestock/registry-livestock-bees.ts:45-56`).
- **Handler:** `manageBeesWater` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:433`).
- **Engine mutation:** validates `0 < quantityL <= 300`, rejects an inactive colony, computes cost `min(300, quantityL) * 2` cents, refuses a duplicate once-key, refuses insufficient cash, then writes `newWater = min(300, current + quantityL)` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:441-521`).
- **Scheduler/Night caller:** direct tool call in `M/A/E`; no work order.
- **Persisted state/invariants:** `waterL` on the colony; the ledger once-key is `colony-water-haul:<year>:<day>:<colonyId>:<actionId|default>` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:485-507`).
- **Observation/alert:** refill clears the `waterStressed` alert when the reserve reaches 1 L or more; the result publishes `newWaterL`.
- **Ledger/NAV:** `utilities` debit / `cash` credit (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:522-532`).
- **Source symbols:** `manageBeesWater`; `colonyWaterHaulCostCents` (`src/farmbench/engine/bees.ts:150`); `WATER_HAUL_CENTS_PER_L` (2).
- **Evidence class:** source-verified.

## What works

The refill is no longer free: it posts a real utilities expense, restores persisted reserve, and refuses a replay with the same idempotency key. A caller can repeat on the same day by supplying a distinct `actionId`.

## What is broken or missing

The chore availability gate is a no-op: `beeChoreWorkerAvailable` ends with `return true` regardless of the worker check (`src/farmbench/engine/labor-system.ts:183-192`), so `beeChoreBlocked` never blocks a water haul (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:65-89`). No worker or owner hours are charged for the 0.5-hour water chore; only the water cost is posted. Finding `ENV73-M2`. Separately, the handler charges for the full requested litres even when the tank has less headroom (`newWater` is capped at 300 but `costCents` is not recomputed from the stored litres), so an overfill request overpays. Finding `ENV73-L1`.
