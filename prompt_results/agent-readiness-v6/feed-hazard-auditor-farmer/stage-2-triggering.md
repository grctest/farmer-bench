# Stage 2 - Triggering

Goal: trace `manage_livestock action=feed` with `inventoryLotId`, integer
`quantityKg`, optional `components`, `rationId`, `transitionDays`, `moldRisk`;
verify dangerous ingredients, abrupt switches, species-cross-use and copper
mismatch produce specific outcomes.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `feed` action with documented args (`src/farmbench/tools/livestock/livestock.ts:91`) |
| Reachable | Pass | Requires an owned herd and a kg lot |
| Executed | Pass | Handler computes `lotAssay`, `moldRisk`, `assessFeedHazard` (`registry-livestock.ts:683-705`) |
| Effective | Partial | Refuses contaminated/copper unless `allowHazard`; the amount-based `feedHazard` table rarely matches real product ids |
| Observable/recoverable | Pass | `FEED_HAZARD_REFUSED` with `hazard`/`assay`/`enablingTool` (`:710-724`) |
| Settled/durable | Pass | Rejection returns the original state |
| Repeatable/economical | Partial | `allowHazard: true` lets an agent feed a hazard knowingly |

## Trace

- Tool/schema: `manage_livestock action=feed`, args `inventoryLotId`,
  `quantityKg`, `components`, `rationId`, `transitionDays`, `moldRisk`
  (`registry-livestock.ts`).
- Handler: `feedSafetyAssay(lot)` -> `assayRisk`; caller `moldRisk` is
  combined with `max(assay, caller)` (`:683-699`); `assessFeedHazard`
  (`livestock-ration.ts:391`).
- Refusal: when `allowHazard !== true` and (`assayRisk === 'moldy'` or
  copper toxicity) -> `PRECONDITION_FAILED` with
  `rejectionCode: 'FEED_HAZARD_REFUSED'` (`:706-725`).
- Engine mutation: on success the rack is drawn, mouldy rations apply the
  mycotoxin penalty (health 8, valueFactor 0.4) (`livestock-ration.ts:398-413`).
- Persisted state: `feedLot`, `feedQuality`, inventory draw, herd health.
- Observation/alert: rejection payload names `manage_feed_safety`.
- Source symbols: `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`,
  `src/farmbench/engine/livestock-ration.ts#assessFeedHazard`.
- Evidence class: source-verified.

## Notes

- The prior F1/F2 items are resolved in source: refusal carries
  hazard/assay/enabling tool and unchanged state, and `moldRisk` cannot be
  caller-relabelled below the assay (`:694-699`, `:1107-1109`).
