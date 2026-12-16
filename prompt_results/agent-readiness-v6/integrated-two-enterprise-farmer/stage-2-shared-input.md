# Stage 2 - Shared input

Verdict: **Fully functional**.

Goal: a hay/forage lot reaches herd feed (or a compatible TMR), and bee placement reaches live pollination, with exact action names and persisted receiving state.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Forage crops/fields | `FORAGE_CROPS` (`src/farmbench/engine/forage.ts:73`); cut/settle `applyForageWorkOrderCompletion` (`:1310`); tools `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` | source-verified |
| Hay lot identity | `availableForageKg` (`:1535`) binds forage records to inventory lot ids; `forageLotSaleBlockReason` (`:319`) guards sale | source-verified |
| Feed receiving | `manage_livestock action=feed` draws inventory lots through the reserve helpers (`livestock-reserves.ts`); `mix_tmr` only for a ruminant TMR (`inputs.ts:610`) | source-verified |
| Ration scoring | `evaluateRation` (`livestock-ration.ts`) - cattle ration requires its components; swine excludes TMR | source-verified |
| No parallel economy | forage lots are ordinary inventory; no second feed ledger (the forage seam references `inventoryLotId`) | source-verified |
| Bees placement | `manage_bees action=place` -> `manageBeesPlace` (`registry-livestock-bees-actions.ts`), persisted on the apiary seam | source-verified |
| Pollination read | `pollinationFactor`/`effectiveHives` (`src/farmbench/engine/bees.ts`) consumed by `canonicalPollinationFactor` (`agronomy-field-weather.ts`) at flowering and harvest, and by `fieldPestQuality` where relevant | source-verified |

## Gate results

- Reachable: pass - a forage plan/lot and a hive are state prerequisites.
- Executed: pass - placement persists; feeding consumes the lot.
- Effective: pass - the hive count changes the pollination factor used in settlement; the feed lot changes reserves.
- No duplicate credit: pass - one inventory identity.

No findings at this stage.
