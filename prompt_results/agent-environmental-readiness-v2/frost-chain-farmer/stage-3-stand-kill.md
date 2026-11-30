# Stage 3 — Stand kill

## What the agent needs

A frost event must kill tender stands through a real factor that mutates the stand, not a notice.

## What works

- `frostKillFactor` (`timing-curves.ts:242-257`) and `gradedFrostFactor` are applied in `agronomy.ts:1308-1331` with `frostBufferC(field)` and hardiness; killed stands become `failed` with `deathCause: 'frost'` and `cumulativeQuality ≤ 0.02` (`agronomy.ts:1399-1412`). [source-verified]
- Chill/frost survival is persisted and cannot be overwritten by a weaker guard (`water-operations.ts:333-343`). [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Planting timing and weather losses`, `lat.md/weather.md#Weather and climate#Field weather`. [source-verified]

## What is broken or missing

- **C-01 (Critical):** [runtime-probed] 0 frost event rolls on seed 1 (catalog p=0.18); growing-season days 130–275 never reach −2.2 °C (first ≤−2.2 at day 276). The kill path is dormant in the audited year. NEW [source-verified]: `arm_disaster_campaign(eventId:'frost')` can stage a catalog frost event, but kill is driven by local weather temperature, not the event flag — perception/reachability improved, causal kill on the audit seed remains open. [source-verified]

## How to fix

Add a fixed-seed frost scenario that injects a cold night inside the growing window, or make the armed event inject its temperature band into `weatherForRunDay`.

## Renewal (current source)

Stage is mechanically live but inert on the audit seed: `frostKillFactor`/`gradedFrostFactor` (`agronomy.ts:1308-1331`) mutate stands to `failed` with `deathCause:'frost'`, but no growing-season night reaches the trigger. This is finding F1; public arming exists but does not inject temperature.
