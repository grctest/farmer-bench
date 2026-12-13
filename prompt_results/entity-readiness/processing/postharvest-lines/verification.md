# Verification - postharvest lines

## What was done

Source-only audit of the post-harvest line seam (`wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer`, plus the shared `flower_grading` bench code) in `/workspace/farmer-bench`. No dispatcher probe, no `bun test`, no full check chain, no live model provider. Nothing was modified outside this target folder.

## Persona and evidence setup

| Item | Value |
|---|---|
| Seed | `farmbench-processing-audit-2026` (declared; not executed) |
| Ruleset | default `standard` |
| Opening scenario | `standard` single-enterprise farm, one post-harvest line owned, one raw produce lot on hand |
| Horizon | one 365-day crop year (Year 0, days 1-365, four phases/day) |

## Evidence classes

**source-verified** from current source; **committed-artifact** from committed tests/docs read but not run; **runtime-probed** none; **historical** prior reports for context only.

## Files and symbols examined

- `src/farmbench/engine/postharvest.ts` (all 818 lines read in the relevant regions: profiles `:45-102`, caps/constants `:160-193`, `kgToLotUnit` `:251-284`, `pruneProcessedDays` `:294-330`, `buildPostharvestLine` `:355-429`, `processHarvestLot` `:427-663`, `advancePostharvestNight` `:676-742`, `disposeExpiredGradedLot` `:745-824`).
- `src/farmbench/engine/value-added-processing.ts` (`SHELF_LIFE_SPOILAGE_SHARE` `:295`, `gradedLotPriceCentsPerKg` `:426-432`, `gradedLotSaleGate` `:444-470`, `processValueAddedBatch` intake `:724-758`).
- `src/farmbench/tools/registry/crop-animal-expansion.ts:60-200` (`build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status`).
- `src/farmbench/tools/registry/market-channels.ts` (`sell_direct` graded gate `:851-870`), `markets.ts` (`sellSpotLot` `:940-1110`), `market-system.ts:1611-1623`, `community.ts:437-457`.
- `src/farmbench/engine/labor-system.ts:546-547` (Night callers), `scoring.ts:824-831` (NAV), `state/invariants.ts` / `state/invariants-extra.ts:2137-2225` (graded-lot invariants), `observe-alerts.ts:2210-2265`, `observe-views.ts:5070-5095`.
- `src/farmbench/engine/grade-discounts.ts`, `flower-quality.ts`, `flower-contract.ts` (units and net weights).
- Catalog: `crops/potato.json` (1,200c/cwt), `crops/pumpkin.json` (4c/lb), `crops/sugar_beet.json` (4,800c/t).
- Docs: `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`.

## Stale premises checked and corrected

1. **"PH-01 is addressed by the single graded gate shared by spot, elevator, logistics and Night outlets"** - not true in current source: `gradedLotSaleGate` is called only from `sell_direct` and the community outlet; spot/elevator/logistics do not read the graded stamps (PH-01).
2. **"`POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` is the shelf life"** - it is the capacity-ledger window; the graded shelf life is the separate `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7`.
3. **`buildProcessingLine`/`processValueAddedBatch`/`VAL-LOT`/integer kilograms** - the post-harvest seam uses `buildPostharvestLine`/`processHarvestLot`, `-GRADED` ids and preserved lots/units (PH-08).
4. **The "packaged bonus unreachable (VF4)" caveat** - `packaged` is schema-admitted (`input-schema-fallbacks.ts:249`) and handler-read (`tools/registry/value-added-processing.ts:131`).

## Environment limitations

None. No path returned EIO.

## What could not be established

- Fixed-seed 365-day dispatcher behaviour and terminal state (would need an authorised probe).
- Actual produce supply, harvested lot values and channel availability.
- Any executed-randomness outcome.
