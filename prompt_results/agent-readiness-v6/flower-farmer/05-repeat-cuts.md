# Stage 5 — Repeat cuts

Audit context: seed `--seed 1` (recorded; not probed), ruleset `realism_v1`, opening scenario `standard`, 40-acre `F-001` (two 20-acre zones), horizon 365 days / 1,460 ticks. Evidence class: `source-verified`.

Scope: schedule a second and third cut from the same stand; verify regrowth, per-cut labour/energy charges, cut counts, unique lot IDs, and that a first cut does not terminate the stand as a grain harvest would.

## Verdict

**Functional (mechanics).** The cut cycle, regrowth, per-cut labour and unique lot ids are all persisted and replay-safe. The capacity blocker from stage 4 (FF-06) still prevents the repeat cuts reaching a sale at opening scale, and the flying hot-day counter (FF-07) carries across cuts.

## Evidence matrix

| Gate | Required | Public tool/action + schema | Registration / availability | Handler / engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Regrowth | stand re-blooms for the next cut | `get_field_status` | — | non-final cut resets `stage:'planted'`, `gddAccrued:0`, `cumulativeQuality:1`, `qualityHistory:[]`; `stageForStandGdd` needs 0.5×650 = 325 GDD to re-enter `flowering` | `createAgronomySystem` each tick | `CropStand` | `flowerCutting.gddToNextCut` | — | `crop-completion.ts` lines 1626–1650; `phenology.ts#stageForStandGdd` | source-verified | Pass |
| Cut count | `cutsThisYear` increments, capped at 4 | `get_field_status` | — | `cutsThisYear = cutting.cutsThisYear + 1`; final cut clears stand; `flowerCutCycleForYear` normalises year boundary | — | `flowerCutting.cutsThisYear`; invariant `flowerCutLedgerError` | `expectedCutsPerYear` exposed | — | `engine/phenology.ts#flowerCutCycleForYear` (line 385), `crop-completion.ts` line 1427 | source-verified | Pass |
| Unique lot per cut | new id each cut | `get_inventory` | — | `FL-${order.id}` mints a fresh lot each completion; no id reuse | — | unique ids; invariants reject duplicates | — | new book value | `crop-completion.ts` line 1599 | source-verified | Pass |
| Per-cut labour | charged once per crop-year-cut | — | — | `postFlowerCutLabour` keyed `field:zone` scope; zoned path appends zone scope; owner/crew cash fallback | scheduler | `extendedSystems.flowerCutLabour.postings` | `get_flower_enterprise_budget` labour/cost stack | labour debit, cash credit | `engine/labor.ts#postFlowerCutLabour`; `engine/crop-zone-commit.ts` line 944 | source-verified | Pass |
| Zoned parity | zone harvest mirrors counters/unit | `harvest_field zoneId` | — | `harvestZone` mints `-cutN` lot, `cutNumber`, appends per-cut history; `assertFlowerCutRolloverReplay` pins the rollover | scheduler | `zone.cropStand.flowerCutting` | `get_field_status` per zone | zone cut labour | `engine/crop-zones.ts#harvestZone` (line 1304), `assertFlowerCutRolloverReplay` (1218) | source-verified | Pass |
| Window cadence | 4 cuts reachable in Jun–Sep | `harvest_field` | — | cut window check; stand re-blooms ~27 days; cut-window pairs allow 4 cuts when cut early in each 20-day window | — | windows `Jun1–20/Jul1–20/Aug1–20/Sep1–20` | `CROP_NOT_MATURE` if out of window | — | `catalog/data/crops/cut_flowers.json` `cutting.windows` | source-verified | Pass (timing-dependent) |
| Hot-day carryover across cuts | counter resets with new cut cycle | — | — | non-final reset spreads the old `stand` (including `floweringHotDays`) | — | stale `floweringHotDays` | heat alert | — | `crop-completion.ts` non-final reset block; `agronomy.ts` line 2006 | source-verified | **Fail — FF-07** |
| Stand not terminated | does not clear the stand like grain | `get_field_status` | — | only the final cut clears; non-final leaves `cropStand` | — | — | — | — | `crop-completion.ts` line 1625 | source-verified | Pass |

## Trace notes

- With the calibrated 12 GDD/day and a 325 GDD re-bloom requirement, a cut taken in the first ~13 days of a 20-day window re-blooms before the next window opens; a cut taken on day 20 of a window cannot reach the next one. The mechanic is coherent, but no tool publishes the windows (FF-10) so an agent has to discover this by refusal.
- `flowerCutCycleForYear` and `assertFlowerCutRolloverReplay` are the single authority shared by both paths; the year-boundary normalizer resets `cutsThisYear` at day 365 / night (`crop-completion.ts` line 1885).
- No per-cut energy charge exists beyond the cooler Night operating memo (`FLOWER_COOLER_OPERATING_MEMO_PREFIX`), which is accounted in `flowerEnterpriseBudget`; cut labour is the recurring per-cut cost.

