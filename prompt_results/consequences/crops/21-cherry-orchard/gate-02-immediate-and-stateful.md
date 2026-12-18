# Gate 2 — Immediate and stateful

**Verdict: Mostly functional.** Every paid action changes persisted state on success; failures
change nothing. Pure omission changes no state at the moment of omission (the first material
effect appears at the next harvest or Night pass), which is the documented design for prune,
thin and skipped harvest.

| Trace field | Current source |
|---|---|
| Public tool / action | The six mutations in `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` plus donation/forced-sale/processing disposal wrappers in `community.ts`, `market-channels.ts`, `value-added-processing.ts`. |
| Handler | Each handler calls its engine function and returns a replacement `FarmState`; dispatcher commits only after validation (`lat.md/tools.md`, committed-artifact). |
| Engine mutation / persisted before→after | `establishBlock` (perennial-blocks.ts 398–509): before, no `perennialBlock`, no structure, cash 10,000,000¢; after, block `{cropId:'cherry', trainingSystem, establishedYearIndex, establishedDay, cropLoadPct:68, yieldHistory:[]}`, structure `{id:'PERENNIAL-<fieldId>', condition:100, resaleValueCents: acres×2,000,000×costFactor}`, cash reduced, one balanced ledger posting. |
| Prune | `pruneBlock` (512–563) → `applyBlockWork` (612–645): stamps `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`, optionally clears `frostInjuryPct` to 0 and stamps `lastFrostInjuryYearIndex`; posts `labor` debit / `cash` credit of `acres×26,000¢` (min 1). |
| Thin | `thinFruit` (566–609) → `applyBlockWork`: stamps `lastThinYearIndex`, `lastThinDay`, `cropLoadPct = Math.round(caller)`; posts `acres×28,000¢`. |
| Harvest | `harvestBlock` (962–1118): appends `FRUIT-<fieldId>-<year>` lot with integer `quantityLb`, integer `valueCents`, `grade`, `fruitSaleBasis`; records a real yield entry; backfills skipped markers; stamps `lastPerennialHarvestYearIndex`. No ledger posting at harvest. |
| Sale / disposal / removal | `sellPerennialFruitLot` (1125–1248) posts `cash` debit / `crop_sales` credit and consumes the lot; `disposePerennialFruitLot` (1257–1318) posts `losses`/`cash` of 2,500¢ and consumes the lot; `removeBlock` (1325–1463) removes structure and block, appends a 4-row-bounded `fieldHistory` entry with `diseasePressurePct`, and posts `cash`/`equipment` salvage at worn resale. |
| Night caller | `agronomy.ts#winterInjuryStampedField` (line 1370) stamps `frostInjuryPct` with **no ledger move**; `structuresWearNight` writes structure condition/resale every 30 days. |
| Observation | Alerts and status (gate 6); the stamp itself is a persisted field, not a notice. |
| Buyer / disposal gate | `FRUIT_REFUSED_GRADES = ['sample']`, `#isFruitInstantSaleBasis`, `lienSaleGuard`, `lienSaleStatusForLot`. |
| Ledger / NAV | `ledger.ts#postLedgerEntry` (balanced, onceKey support), `scoring.ts#computeNav` / `#forcedLiquidationNav`. |
| Evidence class | **source-verified**; no runtime probe. |

### Material-effect ledger

| Action | First persisted mutation | Ledger | NAV |
|---|---|---|---|
| Establish | block + structure | equipment debit / cash credit, cost `acres×2,000,000×costFactor` | cash −cost, structures +resale; holding-basis neutral at creation |
| Skip prune | none at the skip; ×0.85 at harvest | none from omission | lower lot value only at harvest |
| Late/duplicate care | none (rejection) | none | none |
| Overload thin | `cropLoadPct` to caller value | one labour/cash posting | lower future lot grade/value |
| Harvest | lot + yield record + `lastPerennialHarvestYearIndex` | none | inventory lot at book value |
| Sale | lot removed, cash up | cash / crop_sales | inventory → cash, 1:1 book value |
| Refused lot | — | — | `sample` lot never settles |
| Disposal | lot removed | losses debit 2,500¢ / cash credit | lot → −2,500¢ cash, no revenue |
| Removal | block + structure gone, history row appended | cash / equipment at worn resale | structure → cash at resale; `navBasisCents − salvageValueCents` haircut reported |
| Night frost | `frostInjuryPct`, `lastFrostInjuryYearIndex` | none | lower future lot value; structure NAV unchanged |

### Positive / negative regression pair

- **Positive:** a successful prune leaves `lastPruneSeasonStartYear` equal to `careSeasonStartYear(day,355,65,yearIndex)` and exactly one labour/cash posting of `26,000¢×acres`; a successful thin leaves `cropLoadPct` equal to the rounded caller value and one `28,000¢×acres` posting.
- **Negative:** a rejected call (`PRECONDITION_FAILED`, `INSUFFICIENT_FUNDS`, `NOT_BEARING`, `DUPLICATE_LOT`, `QUALITY_REFUSED`, `SALE_REQUIRES_LIEN_RELEASE`) returns the original state object unchanged and posts no ledger line.
