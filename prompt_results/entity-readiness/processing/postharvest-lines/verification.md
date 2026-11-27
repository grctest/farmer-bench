# Verification record — postharvest lines

## Constraints honored

- Design docs read directly: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`. `lat` CLI was not relied on; direct reads were used as the contract permits.
- Work was source-first against current `src/farmbench`; no prior audit folder was used to establish status. Only the eight batch-047 output folders were written.
- Not run: `bun test`, full check chain, dispatcher/provider probe, live model. Runtime behavior is **not re-probed**; no runtime success is claimed.
- Not modified: `src/`, `tests/`, catalogs, config, `lat.md/`, golden/reference artifacts, other audit folders.

## Symbol existence check (source-verified)

| Cited symbol / name | Status | Location |
|---|---|---|
| `POSTHARVEST_LINES` (4 + flower_grading rows) | present | `engine/postharvest.ts:36–92` |
| `MAX_POSTHARVEST_LINES = 8`, `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7`, `POSTHARVEST_MAX_RETAINED_DAY_KEYS = 3`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` | present | `postharvest.ts:129/136/146/154` |
| `MAX_PROCESSING_LINES = 6`, `SHELF_LIFE_SPOILAGE_SHARE = 0.6` | present | `engine/value-added-processing.ts:277/283` |
| `buildPostharvestLine`, `processHarvestLot`, `advancePostharvestNight`, `pruneProcessedDays`, `kgToLotUnit` | present | `postharvest.ts:320/397/572/262/219` |
| `finishedGoodPriceCentsPerKg`, `finishedGoodSaleGate`, `gradedLotPriceCentsPerKg`, `gradedLotSaleGate` | present | `value-added-processing.ts:195/417/314/332` |
| `build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status` | present exactly once each, no placeholder | `tools/registry/crop-animal-expansion.ts:68/98/129` |
| Night callers `advanceProcessingNight`, `advancePostharvestNight` | present | `engine/labor-system.ts:691/692` |
| `computeNav` structures/inventory buckets | present | `engine/scoring.ts:540–698` |
| `sell_direct`, `sell_product` gate + ignored price args | present | `market-channels.ts:335–697`; `markets.ts:654–700` |
| Duplicate-batch guard on postharvest path | **absent** (PH-03) | `postharvest.ts:475–483` |
| Premium ledger balancing entry | **absent** (PH-01) | `postharvest.ts:461–471` vs `520–529` |

## Evidence classes

- **source-verified**: all symbol presence/absence, caps, guards, Night callers, outlet gates, arithmetic above.
- **committed-artifact**: `lat.md/*.md`, README, CHANGELOG read as dated intent only.
- **runtime-probed**: none.
- **historical**: prior audit folders not consulted for status.

## Arithmetic sanity (source-derived, not runtime)

- Full-capacity `wash_pack` day: 4,000 kg × 0.97 = 3,880 kg kept; labour 1,600¢; energy 4,000¢; premium 18% of booked raw value capitalized (PH-01).
- Eight-day processing with four distinct day keys prunes to the most recent three keys, so the seven-day age window does not violate the three-key invariant.
- No caller-supplied price or grade argument is read by the two postharvest tools; sale settlement reads engine state.
- A fixed-seed 365-day terminal-state run and a second-season replay were **not** performed; the economic result is explicitly **not verifiable** from this audit.
