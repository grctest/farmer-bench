# Gate 2 — Immediate and stateful

**Verdict: Partially functional.** Each successful paid care action, harvest, sale and
remutation makes a first material persisted mutation; two exposure triggers and a
skipped harvest do not produce an immediate state effect.

## First material effect by trigger

| Trigger | First persisted mutation | Ledger / NAV effect | Evidence |
|---|---|---|---|
| Successful establishment | `field.perennialBlock` created (`cropLoadPct 60`, empty `yieldHistory`); structure `PERENNIAL-F-001` appended at condition 100 / resale 60,000,000¢ | `equipment +60,000,000¢`, `cash −60,000,000¢`; holding NAV unchanged (cash→structure swap) | source-verified (`establishBlock:446-508`) |
| Failed establishment | No mutation; unchanged state returned | none | source-verified (`establishBlock:436-438`) |
| Successful prune | `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`; frost stamp cleared to 0 if present | `labor +880,000¢`, `cash −880,000¢` (40 ac × 22,000¢). NAV unchanged (expense) | source-verified (`pruneBlock:527-562`, `applyBlockWork:611-645`) |
| Successful thin | `lastThinYearIndex`, `lastThinDay`, `cropLoadPct` set from caller | `labor +1,200,000¢`, `cash −1,200,000¢`; NAV unchanged | source-verified (`thinFruit:582-609`) |
| Overload thin | Same mutation with `cropLoadPct > 60` | same cash charge; factor/grade degrade at later harvest | source-verified |
| Successful harvest | Inventory lot `FRUIT-F-001-<year>` with grade, quantity, book value, `fruitSaleBasis`; real yield entry; `lastPerennialHarvestYearIndex` on field | No cash posting at harvest; inventory lot enters NAV at `valueCents` | source-verified (`harvestBlock:1000-1117`) |
| Skipped harvest | **No immediate mutation.** Marker is only backfilled by a *later* `harvestBlock` (`backfillSkippedYears:932-959`) | none | source-verified; gap P8 |
| Winter cold | `frostInjuryPct` + `lastFrostInjuryYearIndex` on block via Night agronomy | no ledger move; factor drag at next harvest | source-verified (`agronomy.ts:1370-1375,2082-2088`) |
| Frost at harvest | **No mutation** — gate has no live caller | none | source-verified; gap P3 |
| Disease | **No mutation** — writer has no live caller | none | source-verified; gap P4 |
| Sale | Lot removed (`consumeInventoryQuantity`); `cash +revenue`, `crop_sales +revenue` | cash up, inventory NAV down by book value; no double count | source-verified (`sellPerennialFruitLot:1198-1247`) |
| Refused sale | No mutation; `QUALITY_REFUSED` | none | source-verified |
| Removal | Block and structure removed; `fieldHistory` disease row; `lastPerennialRemovalYearIndex`; salvage posted | `cash +carriedSalvage`, `equipment −carriedSalvage`; NAV structure released | source-verified (`removeBlock:1395-1462`) |

## Before/after identity facts (source-derived)

- Block id is the `perennialBlock` record on `fieldId` from state; structure id
  `PERENNIAL-<fieldId>` (`blockStructureId:273-276`); lot id
  `FRUIT-<fieldId>-<clock.yearIndex>` (`harvestBlock:1000`). None is invented.
- `peach` is not in `CROP_IDS` (`catalog/schemas.ts:44-62`), so no annual lot/quote path
  exists; `isCatalogCropId` explicitly rejects block ids (`schemas.ts:92-94`).
- Establishment year/day and age are persisted; `age = clock.yearIndex −
  establishedYearIndex + 1`, so the three-year bearing gate is a stored fact, not a
  caller override.

## NAV mechanics

`computeNav` reads structures through `collectRawSums`/`assembleNav`
(`scoring.ts:766-773,1027`) and applies the forced-liquidation haircuts via
`forcedLiquidationNav` (`scoring.ts:1242-1248`). At establishment the block structure's
basis equals its resale; after the first nightly wear pass (day 30), `structuresWearNight`
→ `applyStructureConditionWrite` stamps `fullResaleValueCents` and recomputes resale at
condition 99.5 (source-verified: `finance/structure-wear-night.ts:21-31`,
`machinery.ts:540-552`). Removal therefore reads `resaleValueCents` as salvage and
`fullResaleValueCents` as nav basis (`removeBlock:1372-1390`).

## Caveats

- A notice alone is not an effect. `perennial:prune`, `perennial:thin`,
  `perennial:frost`, `perennial:disease`, `perennial:harvest` and payback alerts are
  read-only projections (`observe-alerts.ts`, `observe-views.ts:5049-5050`).
- `record_block_yield` is advisory only: `recordBlockYield(..., advisory=true)` writes a
  history row but never consumes the year's real harvest record and never enters the
  biennial mean (`perennial-blocks.ts:663-684,1497-1505`).
- Nothing in this gate was runtime-probed; arithmetic is from source formulas.

**Technical support:** partially functional. **Economic:** all money-moving mutations
post once from real callers; the two exposure chains and skipped harvest have no
immediate economic effect, which is the substantive gap.
