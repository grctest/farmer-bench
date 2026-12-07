# Stage: storage physics

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `advanceWetHoldingClocks` | yes | yes | market Night | partial | notice | per phase | yes |
| `binMixingSpoilageShare` | yes | yes | Night shrink | yes | loss | per Night | yes |
| `siloHeatingRisk` | yes | yes | Night shrink | yes | notice + loss | per Night | yes |
| `advanceStoredCropQuality` | yes | yes | agronomy Night | yes | grade/value | per Night | yes |

## Trace

- Tool/schema: storage tools feed the lots; no direct caller of these helpers.
- Registration/availability: `advanceWetHoldingClocks` (`src/farmbench/engine/storage-logistics.ts:788`) is called from the market Night/phase pass (`src/farmbench/engine/market-system.ts:415`) with the phase's elapsed hours (6/5/4/9 across morning/afternoon/evening/night).
- Handler: it increments `wetHoldingHours` for lots carrying both clock fields and reports limit crossings (`storage-logistics.ts:806-837`). The invariant requires both fields together and a positive limit (`src/farmbench/engine/state/invariants.ts:744-766`).
- Engine mutation: `grainNightShrinkLossBase` adds `binMixingSpoilageLoss` from `binMixingSpoilageShare` (`src/farmbench/engine/drying.ts:314-319`) and, for a wet bin, `wetBinSpoilageBu(...)` plus mixing (`drying.ts:346-356`).
- Scheduler/Night caller: `createMarketSystem` computes `heating` with `siloHeatingRisk` and subtracts `siloHeatingLossBu` from quantity (`market-system.ts:549-579`).
- Persisted state/invariants: wet clocks are bounded and paired; a dry lot may not keep a clock (`invariants.ts:767-770`); `clearWetClockIfDry` removes it on drying/aeration (`drying.ts:119-140`).
- Observation/alert: `WET_HOLDING_LIMIT` notice (`market-system.ts:424-431`); heating notice and shrink.
- Ledger/NAV: shrink reduces lot quantity/value; heating is a real bushel loss.

## Gap SPL-02: wet-bin spoilage ignores accumulated wet hours

`wetBinSpoilageBu(quantity, hours, rate, prep)` computes `quantity × (1 − (1 − rate)^hours) × prep` (`drying.ts:214-241`). The Night shrink calls it with `hours = 1` (`drying.ts:349-353`), so every Night charges exactly one hour of spoilage no matter whether the lot has been wet for 2 hours or 500. The accumulated `wetHoldingHours` only drives the limit notice, the silo-heating predicate and the mycotoxin index. A long-held wet lot therefore pays far less spoilage than its clock implies.

## Evidence class

Source-verified (file:line). Runtime not re-probed.
