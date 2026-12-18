# Gate 7 — Recoverable at real cost (grape vineyard)

Run identity: seed `1`, `realism_v1`, opening `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. No runtime probe authorized.

**Verdict: Partial.** Prune, harvest, sell and remove are reachable, bounded and charged once; the paid prune genuinely restores lost bearing after frost. But the paid thin recovers nothing when the block is already at target, the block's structure has no repair, and removal returns resale value, never establishment capital.

## Trace tuple

| Element | Value | Evidence |
|---|---|---|
| Public tool/action and schema | `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block`, `disposePerennialFruitLot` (via donation/refusal paths) | source-verified |
| Registration / availability predicate | `M/A/E`; no state predicate; owner-hour gate applies | source-verified |
| Handler | `registry/perennial-blocks.ts` | source-verified |
| Engine mutation | `applyBlockWork` patch+ledger; `harvestBlock` history+lot; `removeBlock` field/structure/ledger; `sellPerennialFruitLot`/`disposePerennialFruitLot` lot+ledger | source-verified |
| Scheduler / Night caller | None: synchronous | source-verified |
| Persisted state | Care stamps, injury, load, history, structure, lot | source-verified |
| Observation / alert | Frost/prune/harvest/disease alerts name the recovery | source-verified |
| Recovery action | The five actions above | source-verified |
| Buyer / disposal gate | Sale refuses `sample`; disposal clears it at 2,500¢ | source-verified |
| Ledger / NAV settlement | Each recovery posts once; NAV moves through structure resale and inventory | source-verified |
| Exact source symbols | `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `removeBlock`, `disposePerennialFruitLot`, `sameYearRemovalChargeCents` | source-verified |
| Evidence class | source-verified | — |

## Recovery comparison (1 acre, bearing age 3, open_center, seed-noise omitted for clarity)

| Action | Cash cost | Owner hours | State effect | Residual |
|---|---|---|---|---|
| Prune in window | 28,000¢ | 2 | clears `frostInjuryPct`; stamped season; no re-injury rest of year | prune stamp; injury can return next year |
| Thin in window | 26,000¢ | 2 | sets `cropLoadPct` | at 70 it changes no factor term; above 70 it *lowers* the factor |
| Harvest | 0¢ cash (3 owner hours) | 3 | mints the year's lot and real history entry | consumes the year's harvest (cannot redo) |
| Sell fruit | 0¢ | 0 | lot → cash at book value | lot gone; no second sale |
| Remove block | 0¢ (2 owner hours) | 2 | block gone; structure removed; salvage = resale; history row | capital not refunded; same-year harvest charge can zero salvage |
| Dispose refused lot | 2,500¢ | 0 | lot removed | loss posted; no revenue |

Worked prune recovery: with frost injury 88 the factor is `0.917 × 0.5 × noise ≈ 0.445–0.459` → grade `sample`; harvest mints about `round(8000 × 0.445) = 3,560 lb × 80 × 0.65 = 185,120¢`, which cannot be sold and costs 2,500¢ to dispose. After a 28,000¢ prune the same block is `0.889–0.917` → `US No. 1`, about `7,336 lb × 80 = 586,880¢`. The prune is a real, bounded recovery (about 401,760¢ of lot value for 28,000¢), but it is only available in the dormant window.

## Gate-specific findings

1. **No repair path for the block structure.** `repair_structure` requires `structure.constructReady === true`, a completed `construct` work order whose id equals `structure.lastConstructWorkOrderId`, and a bound delivered loader (`registry/machinery-repair.ts:508-561`). `establishBlock` creates the structure with none of those, so every repair attempt returns `PRECONDITION_FAILED` with `enablingTool: start_work_order`; the tool's own flow cannot be completed for a `PERENNIAL-*` id. Monthly wear (0.5 condition/month) and storm/fire damage are therefore permanent. Fix: exempt `PERENNIAL-*` structures from `structuresWearNight`, or let the block's prune pass restore structure condition through `applyStructureConditionWrite`.
2. **The thin recovery is a no-op at target.** With load already 70, paying 26,000¢ changes no factor term. Only an agent that first overloads can "recover" by thinning.
3. **Removal returns the resale basis only.** `removeBlock` pays `structure.resaleValueCents` (after wear/storm), never establishment cost, and the same-year establish+harvest+remove case zeroes salvage (`sameYearRemovalChargeCents`). This is correct anti-refund behaviour and is disclosed as `salvageBasis: 'structure-resale'` / `removalHaircutCents`.
4. **Winter injury is stamped once per year from the first cold Night, not the coldest.** `blockWinterInjuryPctForCold` returns 0 when `lastFrostInjuryYearIndex === clock.yearIndex` (`perennial-blocks.ts:744`), so a mild first frost followed by a severe cold snap keeps the mild injury. Fix: raise the persisted stamp to the season maximum until the paid prune, keeping prune's rest-of-year immunity as a separate flag.
5. **No action restores establishment value or a lost grade for free.** Prune is paid, harvest is once, sale pays book value, and disposal costs cash.

Positive regression (specified): establish, force injury 88, prune in window, harvest → grade `US No. 1`, one lot, prune posted once. Negative: harvest without prune → `sample` lot, sale `QUALITY_REFUSED`, disposal 2,500¢.
