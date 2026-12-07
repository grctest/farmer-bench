# Stage 3 - Wet bin

Does the wet-bin spoilage rate apply per hour when a damp lot enters storage?

**Verdict: Partially functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `WET_BIN_SPOILAGE_RATE_PER_HOUR` is published. |
| Reachable | Yes | A wet lot with a holding clock reaches the wet-bin branch. |
| Executed | Source-verified | `src/farmbench/engine/drying.ts:346-357`. |
| Effective | Partial | The per-hour rate is applied for exactly one hour per Night. |
| Observable/recoverable | Yes | `wetHoldingHours`/`wetHoldingLimitHours` and `WET_HOLDING_LIMIT` notice; aeration/drying clears the clock. |
| Settled/durable | Yes | Loss is written to inventory and the ledger. |
| Repeatable/economical | Partial | Repeats, but under-prices the elapsed holding time. |

## Per-stage trace

- **Tool/schema:** `manage_storage` actions `aerate`, `dry`, `dry_batch`, `enter_bin`; `store_grain`.
- **Registration/availability:** `store_grain` stamps a wet clock when storing a damp lot (`src/farmbench/tools/registry/storage.ts:2112-2186`). `manage_storage` dispatches the recovery actions (`src/farmbench/tools/registry/storage.ts:1810-1863`).
- **Handler:** `advanceWetHoldingClocks` (`src/farmbench/engine/storage-logistics.ts:788`); `grainNightShrinkLoss` (`src/farmbench/engine/drying.ts:388`).
- **Engine mutation:** each phase advances the clock by the phase window length (`src/farmbench/engine/market-system.ts:413-417`); the Night window is 9 hours, and a full day is 24. The Night shrink branch passes `hours = 1` to `wetBinSpoilageBu` (`src/farmbench/engine/drying.ts:346-357`).
- **Scheduler/Night caller:** `createMarketSystem` Night pass (`src/farmbench/engine/market-system.ts:436`).
- **Persisted state/invariants:** `wetHoldingHours` and `wetHoldingLimitHours` live on the lot; `advanceWetHoldingClocks` only increments lots that already carry both. `clearWetClockIfDry` removes them after drying/aeration reaches safe moisture (`src/farmbench/engine/drying.ts:119-140`).
- **Observation/alert:** the limit-crossing notice is emitted once per lot/day (`src/farmbench/engine/market-system.ts:419-433`); storage and sales views publish wet hours.
- **Ledger/NAV:** wet-bin loss is part of the same `storageLossCents` posting and the same reduced lot value as Stage 2.
- **Source symbols:** `WET_BIN_SPOILAGE_RATE_PER_HOUR` = 0.001 (`src/farmbench/engine/drying.ts:285`); `wetBinSpoilageBu` (`src/farmbench/engine/drying.ts:214`).
- **Evidence class:** source-verified.

## What works

A damp lot stored in a bin gets a persisted holding clock, the clock advances with real elapsed phase hours, crossing the limit raises a notice, and spoilage is settled through the shared Night shrink/ledger path. Drying or aeration can clear the clock.

## What is broken or missing

The loss call prices one hour per Night even though the clock advanced for the whole day. At `0.001/hour`, a 24-hour day should remove about `2.37%` of the lot (`1 - 0.999^24`), but the code removes about `0.1%` (`1 - 0.999^1`). That is finding `ENV72-M1`. Separately, a lot that is both wet and staged outdoors takes the open-air branch before the wet-bin branch, so its wet clock advances without wet-bin spoilage. That is finding `ENV72-H2`.
