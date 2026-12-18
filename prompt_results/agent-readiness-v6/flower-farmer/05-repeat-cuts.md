# Stage 5 — Repeat cuts

**Audit config (all rows below):** seed `1` (recorded, **not executed**), ruleset `realism_v1`, opening scenario `standard`, horizon 365 days / 1,460 ticks. Runtime behavior **not re-probed**.

**Stage verdict: Fully functional (source-verified technical support).** The same stand is cut up to `expectedCutsPerYear` times: each non-final cut increments a persisted counter, resets GDD/quality for regrowth, charges its own labour posting, and mints a distinct `-cutN`/work-order lot. The first cut does not terminate the stand as a grain harvest would; the year boundary resets the counter from persisted cycle state.

## Evidence matrix

| Claim | Public tool / action | Registration & availability | Handler / engine mutation | Scheduler / Night caller | Persisted state & invariant | Source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Second/third/fourth cut from same stand | `harvest_field` (repeat) | same single registration; phase `M/A/E` | each completion re-checks `flowerStandHarvestReady`, requires a fresh window and `cutsThisYear < expectedCutsPerYear` | scheduler completion per work order | `stand.flowerCutting.cutsThisYear` | `engine/phenology.ts#flowerStandHarvestReady` (402); `engine/crop-completion.ts:1422-1428` | source-verified |
| Regrowth after a cut | (completion reset) | — | non-final cut resets `stage: 'planted'`, `gddAccrued: 0`, `qualityHistory: []`, `cumulativeQuality: 1`, `biologicalYieldPerAcre: 0`; next window re-accumulates GDD to `flowering` | Night `advanceStandDay` | stand GDD/stage fields | `engine/crop-completion.ts:1626-1644`; `engine/phenology.ts#stageForStandGdd` (650) | source-verified |
| Per-cut labour / energy charged | (completion posting) | — | `postFlowerCutLabour` key is `${yearIndex}:${cropId}:${cut}` field/zone-scoped, so two cuts cannot dedupe into one posting | Night labour system | `extendedSystems.flowerCutLabour.postings` with `cut` | `engine/labor.ts#postFlowerCutLabour` (253), `#flowerCutPostingKey` (217); `engine/crop-completion.ts:1497-1504` | source-verified |
| Distinct lot ids / cut counts | `get_inventory` | phase `*` | whole-field lot id `FL-${order.id}` (unique per order); zoned lot id appends `-cutN` with `cutNumber`; one history row per cut | — | inventory ids unique; four cuts → four lots/four rows | `engine/crop-completion.ts:1592`; `engine/crop-zones.ts#harvestZone` (cut id + cutNumber), `flowers.md:25` | source-verified |
| Year-boundary rollover | Night / `end_day` | — | `flowerCutCycleForYear` resets `cutsThisYear: 0` and cycle start when `yearIndex > cycleStartYearIndex`; invariants pin day-365/730 replay | Night advance | `cycleStartYearIndex`, `cutsThisYear` | `engine/phenology.ts#flowerCutCycleForYear` (381); `engine/crop-zones.ts#assertFlowerCutRolloverReplay` (1148-1175); `engine/flower-enterprise.ts#flowerDemandRolloverSnapshot` (765) | source-verified |
| Final cut clears stand + history | (completion) | — | `finalCut = cutsThisYear >= expectedCutsPerYear`; clears stand and writes cumulative bunch yield once per crop year via `withFieldHistoryOncePerCropYear` | — | field history row | `engine/crop-completion.ts:1427-1428,1614-1625` | source-verified |

## Complete trace

- **Exposed:** no new tool — repeat cuts reuse the single `harvest_field` registration, keeping the public surface stable.
- **Reachable:** each cut must land inside a distinct catalog window. For `cut_flowers` the windows are Jun 1–20, Jul 1–20, Aug 1–20, Sep 1–20 (run days 93–112, 123–142, 154–173, 185–204), so four cuts fit inside the 365-day horizon. Static timing note (not a finding): a non-final cut resets GDD to 0, and reaching `flowering` again needs `0.5 × 650 = 325` GDD, so an agent should cut early in each 20-day window; the windows are 30 days apart at their starts, which is enough at typical summer GDD rates. This is source-derived arithmetic, **not** a runtime-probed success claim.
- **Executed:** each completion calls `applyFlowerHarvestCompletion` through `crop-completion-harvest.ts:637`; `flowerCutCycleForYear` normalizes the counter at a year boundary before the readiness gate; the labour posting key includes the cut number and field/zone scope, so per-cut costs post once.
- **Effective:** cutsThisYear advances 1→2→3→4; the stand stays `planted`→`flowering` between cuts; each cut mints a unique bunch lot with its own grade and value; the final cut clears the stand and writes cumulative yield.
- **Observable/recoverable:** `get_flower_enterprise_budget` publishes `cutCount`, `bunchesOnHand`, `cullSharePct`, demand headroom and provenance ids; notices are id-keyed. (Provider schema caveat: FF-06 affects the crop selector on that read.)
- **Settled/durable:** `flowerDemandRolloverSnapshot` pins settlement keys/cull totals across a season boundary; invariants reject duplicate settlement keys, unknown crop ids, invalid cut counters (`invariants-extra.ts:3215-3275`, `invariants.ts:1141-1174`).
- **Repeatable:** a second planting-to-sale cycle repeats stages 2–7; the cut counter is per crop-year and resets at rollover.

## Fix pointer

None — no repeat-cut finding in this pass.
