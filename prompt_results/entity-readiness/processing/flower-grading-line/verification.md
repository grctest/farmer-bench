# Verification - flower grading line

## What was done

Source-only audit of the flower grading/packing line and the bouquet value-added sibling in `/workspace/farmer-bench`. No dispatcher probe, no `bun test`, no full check chain, no live model provider. Nothing was modified outside this target folder.

## Persona and evidence setup

| Item | Value |
|---|---|
| Seed | `farmbench-processing-audit-2026` (declared; not executed) |
| Ruleset | default `standard` |
| Opening scenario | `standard` flower enterprise, flower cooler built, grading bench owned, cut-flower bunches on hand |
| Horizon | one 365-day crop year (Year 0, days 1-365, four phases/day) |

## Evidence classes

**source-verified** from current source; **committed-artifact** from committed tests/docs read but not run; **runtime-probed** none; **historical** prior reports for context only.

## Files and symbols examined

- `src/farmbench/engine/postharvest.ts` (profiles `:45-102`, `kgToLotUnit` `:251-284`, `pruneProcessedDays` `:294-330`, `buildPostharvestLine` `:355-429`, `processHarvestLot` `:427-663`, `advancePostharvestNight` `:676-742`, `disposeExpiredGradedLot` `:745-824`).
- `src/farmbench/engine/value-added-processing.ts` (profiles `:56-197`, bouquet `:158-170`, conversion `:264-286`, gates `:207-215`, `:426-432`, `:444-470`, `:533-574`, batch `:724-1019`, Night `:1029-1138`, disposal `:1141-1215`).
- `src/farmbench/engine/flower-quality.ts` (`flowerHarvestGrade` `:56-79`, `evaluateFlowerQuality` `:82-128`, `advanceFlowerQuality` `:153-207`, `persistedFlowerSaleGrade` `:240-255`), `flower-contract.ts` (grades `:33-39`, net weights `:57-62`), `flower-enterprise.ts` (`advanceFlowerEnterpriseNight` `:962-1017`), `crop-quality.ts` (`advanceStoredCropQuality` `:1218-1320`).
- `infrastructure-assets.ts` (`FLOWER_COOLER_CAPITAL_CENTS` `:370`, build spec `:372-386`, `flowerCoolingGate` `:435-481`), `storage.ts` (`holdFlowers` `:1750-1800`, `manage_storage` `:2340`).
- `direct-channels.ts` (grade acceptance `:63-80`, premium `:92-...`), `grade-discounts.ts` (florist entries `:67-73`), `market-sale-paths.ts` (`settledLotPriceCents` `:474-720`), `markets.ts` (`sellSpotLot` `:940-1110`), `market-channels.ts` (`sell_direct` `:465-1300`), `market-system.ts` (finished-good gate `:1611-1623`).
- `structures.ts` (`structureInUse` `:56-130`, `sell_structure` `:176-215`), `scoring.ts:824-831`, `invariants-extra.ts:941-993`, `:2137-2225`, `labor-system.ts:546-547`, `agronomy.ts:2148-2155`, `observe-alerts.ts:2114-2265`, `observe-views-slices.ts:215`, `observe.ts:3954-3957`.
- `tools/registry/crop-animal-expansion.ts:70-200`, `tools/registry/value-added-processing.ts:85-316`, `tools/registry/market-channels.ts`, `tools/registry/markets.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`.
- Catalog: `crops/cut_flowers.json` (650c/bunch), `crops/sunflower_flowers.json` (900c/bunch).
- Docs: `lat.md/flowers.md`, `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`.
- Tests read, not run: `tests/unit/engine/enh-bouquet-grade.test.ts`, `tests/unit/engine/enh-flower-night-notices.test.ts`, `tests/unit/engine/enh-flower-cost-stack.test.ts`.

## Stale premises checked and corrected

1. **"The current source has no flower grading line and no florist grades."** False in current source: `POSTHARVEST_LINES.flower_grading` exists (`postharvest.ts:90-101`) and `FLOWER_GRADES` is the a/b/c/cull ladder (`flower-contract.ts:33-39`). What is missing is the `flower_grading_line` value-added identity and grading at the bench.
2. **"FG-01 is resolved: cull bunches are barred from premium florist outlets and no caller price argument exists."** The outlet/price half is verified; the cull intake half is not - the bench accepts cull.
3. **"FG-02/FG-04 (cooling/packing binding and the packaged shelf-life helper) were still open."** `packaged` is now schema-admitted (`input-schema-fallbacks.ts:249`) and handler-read (`tools/registry/value-added-processing.ts:131`); cooling binds only at the sale gate, not the line.
4. **"Cooler capital is the single `FLOWER_COOLER_CAPITAL_CENTS` authority."** Verified (`infrastructure-assets.ts:370`).

## Environment limitations

None. No path returned EIO.

## What could not be established

- Fixed-seed 365-day dispatcher behaviour, terminal state and grade distribution persistence under an actual run (would need an authorised probe).
- Actual flower yields, prices and channel availability.
- Any executed-randomness outcome.
