# Gate 2 — Immediate and stateful

The first material effect of an omission or action changes persisted state, not just a projection.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `stock_fish_pond(fingerlings)` sets health/survival/ration; `manage_fish_pond(ration)` stamps care; `build_fish_pond(fieldId, acres)` creates the structure; `harvest_fish_pond` mints a lot. | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` |
| Registration/availability predicate | Same registry entries as gate 1; handlers return the mutated `FarmState` on `code: 'OK'`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#invokeTool` |
| Handler | Stocking writes `healthPct: 100`, `survivalPct: 100`, `growthDays: 0`, `ration: 'plan'`, `lastCareYearIndex/Day`; care writes `healthPct +10` (cap 100) and `ration`. | `src/farmbench/engine/animal-enterprises.ts#stockFishPond`, `#careForFishPond` |
| Engine mutation | Night maps every stocked pond: `healthPct` ±2/+3/-3 - shortage*5 clamped `[30,100]`; `survivalPct` *= `1 - mortality` clamped `[40,100]`; `fingerlings` reduced by integer deaths; `waterShortagePct` written. | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` lines 503-561 |
| Scheduler/Night caller | `createAquacultureSystem.run` supplies the completed clock; the tick is skipped only when phase is not `night` or no pond is stocked. | `src/farmbench/engine/systems.ts#createAquacultureSystem`; `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` lines 465-471 |
| Persisted state | `extendedSystems.aquaculture.ponds` replaced wholesale on the Night return; `residueLb` written at harvest; structure `condition: 100`, `resaleValueCents = capitalCents` at build. | `src/farmbench/engine/animal-enterprises.ts#FishPondState`, `#buildFishPond`, `#harvestFishPond` |
| Observation/alert | First shortage >5% emits `POND_WATER_SHORTAGE` with delivered vs demand on the same Night; any death emits `POND_MORTALITY`. | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` lines 579-600 |
| Recovery action | Paid care raises health and re-stamps `lastCareDay`; it does not restore lost `fingerlings` or reverse recorded `survivalPct`. | `src/farmbench/engine/animal-enterprises.ts#careForFishPond` |
| Buyer/disposal gate | Deaths are disposed at 5 cents each the same Night; sale refuses `DEAD_FISH_NOT_SALEABLE`, `INSUFFICIENT_INVENTORY`, `INVALID_QUANTITY`. | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` lines 563-577, `#sellFish` lines 998-1021 |
| Ledger/NAV settlement | `postLedgerEntry` debits `losses` and credits `cash` for disposal; `finance.cashCents` recomputed from the ledger, not from a stored delta. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents` |

State changes are immediate and persisted for every implemented trigger. The read-only `advance_aquaculture_night` public tool is explicitly `previewOnly: true` and cannot be mistaken for the mutation authority.

- **MISSING — first-order oxygen state change.** There is no dissolved-oxygen field; water shortage is the only verified immediate water-stress proxy.
- **MISSING — immediate disease or contamination state on a pond or lot.**

Verdict: Fully functional
Evidence class: source-verified
