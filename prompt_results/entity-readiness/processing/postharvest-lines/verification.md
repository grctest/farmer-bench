# Verification — postharvest lines

## Frame

- Seed **7**, ruleset `standard`, default opening (no postharvest line or graded lot), horizon 365 days / 1460 ticks.
- Source-only: **no** `bun test`, check chain, dispatcher probe or live provider. Runtime behavior **not re-probed**; economics **not verifiable** for any seed.

## Evidence classes used

| Class | Instances in this folder |
|---|---|
| source-verified | Every stage matrix row; all finding evidence; all `src/farmbench/**` symbol/line citations |
| committed-artifact | `lat.md/crop-operations.md`, `README.md`, `CHANGELOG.md` (design context only, not status) |
| runtime-probed | None |
| historical | Prior audit folders and stale prompt wording, used only to identify now-fixed items |

## Source symbols read (current)

`engine/postharvest.ts`: `POSTHARVEST_LINES`, `MAX_POSTHARVEST_LINES`, `POSTHARVEST_PROCESSING_WINDOW_DAYS`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, `POSTHARVEST_MAX_RETAINED_DAY_KEYS`, `buildPostharvestLine`, `processHarvestLot`, `pruneProcessedDays`, `advancePostharvestNight`.
`engine/value-added-processing.ts`: `PROCESSING_LINES`, `MAX_PROCESSING_LINES`, `SHELF_LIFE_SPOILAGE_SHARE`, `finishedGoodPriceCentsPerKg`, `gradedLotPriceCentsPerKg`, `gradedLotSaleGate`, `finishedGoodSaleGate`, `buildProcessingLine`, `processValueAddedBatch`, `advanceProcessingNight`.
`tools/registry/crop-animal-expansion.ts`: `build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status`. `tools/registry/value-added-processing.ts`: value-added tools. `tools/registry/market-channels.ts`, `tools/registry/markets.ts`, `engine/market-sale-paths.ts`: sale outlets and pricing. `engine/labor-system.ts:691-692`: Night callers. `engine/scoring.ts`, `engine/state/invariants-extra.ts:134`, `engine/observe-alerts.ts`, `engine/observe-views.ts`: NAV, invariants, alerts, enabling tools.

## Gap re-verification summary

| Prompt-claimed gap | Current source | Disposition |
|---|---|---|
| Single spoilage helper | Two nightly helpers, both live | **resolved** |
| `MAX_PROCESSING_LINES = 6` bounds postharvest | `MAX_POSTHARVEST_LINES = 8` is the correct bound | **resolved** |
| Premium posted | Not posted | **open PH-01** |
| Quality-fed grade | Fixed `A` for non-flower | **open PH-02** |
| Duplicate batch rejected | No guard on this path | **open PH-03** |
| Caller-proof price | Holds at all outlets | verified, doc drift PH-04 |

No source, test, config, `lat.md`, prompt or reference artifact was modified.
