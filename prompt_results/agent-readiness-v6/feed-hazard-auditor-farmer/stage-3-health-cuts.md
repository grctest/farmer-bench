# Stage 3 — Health cuts (feed-hazard auditor)

## Stage verdict

**Functional (with economic gap noted at stage 7).** Feed-time health cuts, dairy dumps and the night active-lot downgrade all reach persisted herd state and publish named notices.

## Scope

Feed-time hazard penalties plus Night active-lot downgrade into herd health, dairy product dumps and named notices through `feedLot`/`feedQuality`.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | Feed handler in `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`; no separate tool | source-verified |
| Provider schema / aliases | `inventoryLotId`, `quantityKg`, `moldRisk`, `transitionDays`, `rationId`, `components` accepted through action schema | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `feedLivestock:476-517` writes `healthPct`, zeroes dairy `productUnits`/`productUnitsByProductId`, stamps `feedQuality` and `feedLot` | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor` scales ration quality; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick:826-871` applies hazard factor, health penalty and mortality | source-verified |
| Scheduler / Night caller | `advanceHerdForTick` via `src/farmbench/engine/livestock.ts#createLivestockSystem` tick pass | source-verified |
| Persisted state / invariants | `feedLot.feedLotId`, `feedQuality.sourceId` bind the lot; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Observation | `src/farmbench/engine/livestock-depth.ts#feedHazardLotNotice` posts `FEED_HAZARD_LOT` notice once per herd/day; result data carries `feedHazardCode` | source-verified |
| Ledger / NAV / scoring | `valueFactor` discount reduces credited feed value; `src/farmbench/engine/scoring.ts#scoreFarmRun` pricers read herd value | source-verified |

## Positive path

A persisted hazardous active lot resolves by `lot.id === (feedLot.feedLotId ?? feedQuality.sourceId)`; the tick computes `probe = feedHazard(productId, need)`, checks wet-holding breach, `moisturePct > 18`, `storageLossPct > 0.1` and sheep/`mineral-mix`, then multiplies feed quality by `feedHazardHealthFactor(4 or 2, 1)`, applies a health penalty and mortality uplift, and emits one named notice on the first night.

## Negative / guard path

`feedHazardLotNotice` returns null when not night, already posted, or the trigger is calm; `feedHazardHealthFactor` throws `RangeError` on non-finite/non-positive tolerance. Calm lots leave `feedQuality` at the value-derived score with no notice.

## Citations

`src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor`, `src/farmbench/engine/livestock-depth.ts#feedHazardLotNotice`, `src/farmbench/engine/livestock-depth.ts#feedHazardTrigger`, `src/farmbench/engine/livestock-depth.ts#feedHazard`, `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

No stage-specific structural defect; the avoided-loss economics gap is recorded at stage 7 (FH-77-4).
