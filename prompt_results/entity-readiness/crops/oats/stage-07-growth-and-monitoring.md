# Stage 07 — Growth and monitoring (oats)

**Stage question:** Do the phenology functions advance an oats stand to 1,100 GDD at a 4.4 °C base, keep vernalization irrelevant, gate daily quality by stage, and publish population/stage/flowering/water/N stress in `get_field_status`?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | `get_field_status` registered (`observability.ts:460`). |
| Reachable | ✔ | source-verified | Any field with a stand has status. |
| Executed | ✔ | source-verified | `runTick` advances stands each day. |
| Effective | ✔ | source-verified | `effectiveGddForDay`, `stageForStandGdd`, `advanceStandDayWithClimate` are live. |
| Observable & recoverable | ◐ | source-verified | Status publishes stage/stress; no oats-specific flowering-date proof. |
| Settled & durable | ✔ | source-verified | Stand persists across ticks. |
| Repeatable & economical | ? | not re-probed | No runtime. |

## Trace

`runTick` → `advanceCropStandTick` (`phenology.ts:616`) → `effectiveGddForDay` (`phenology.ts:1064`) → `solarGddModifier` (`phenology.ts:1103`) → `stageForStandGdd` (`phenology.ts:588`) → `dailyQualityProduct` (`phenology.ts:740`) → stand `gddAccrued`, stage, quality history → `buildObservation` / `get_field_status`.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Stand creation | `src/farmbench/engine/phenology.ts:374` `createCropStand` | source-verified | Present |
| GDD per day | `src/farmbench/engine/phenology.ts:439` `gddForDay` | source-verified | Present |
| Stage from GDD | `src/farmbench/engine/phenology.ts:465` `stageForGdd`, `:588` `stageForStandGdd` | source-verified | Present |
| Climate advance | `src/farmbench/engine/phenology.ts:1129` `advanceStandDayWithClimate` | source-verified | Present |
| Effective GDD | `src/farmbench/engine/phenology.ts:1064` `effectiveGddForDay` | source-verified | Present |
| Photoperiod | `src/farmbench/engine/phenology.ts:1011` `photoperiodFactor` | source-verified | Present |
| Vernalization irrelevant | `oats.json` `gdd.vernalization_included: false`; `phenology.ts:979` `vernalizationProgress` | source-verified | No vernalization requirement |
| Quality gated by stage | `src/farmbench/engine/phenology.ts:740` `dailyQualityProduct` | source-verified | Present |

## Source-verified specifics

- Oats has `vernalization_included: false`, so `VERNALIZATION_REQUIRED_CHILLING_HOURS` (`phenology.ts:134`) is not applied as a requirement; the stand matures on GDD alone.
- `stageForStandGdd` and `solarGddModifier` are the current stage authorities named in the prompt's implementation notes; both are exported and used.

## Gaps

- No oats-specific confirmation that `predictedFloweringDayFor` (`phenology.ts:23`) is included in `get_field_status`; it is a shared observation path.
- An agent that cannot see a lagging stand or boot–anthesis drought would have a real finding; the status tool is present but runtime display is **not re-probed**.
