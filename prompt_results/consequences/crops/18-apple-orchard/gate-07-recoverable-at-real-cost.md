# Gate 07 — Recoverable at real cost

**Verdict: Partial.** Prune, thin, harvest, sell, paid disposal and removal are reachable, bounded and
charged once, and prune clears frost injury. Recovery cannot silently restore full grade or the
establishment basis — except that the post-harvest laundering path (F1) upgrades a refused/low-grade
lot for a processing fee, which is the dominant recovery defect.

## Required trace tuple

| Field | Value |
|---|---|
| Public tool / action / schema | `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `donate`/`process_harvest_lot`/forced-sale channel (dispose routes), `remove_perennial_block`, `pay_off_lien`/`release_lien`. |
| Registration / availability predicate | perennial group `M/A/E` with `perennialCapacityGate`; disposal routes gated by their own domains. |
| Handler | care handlers `chargePerennialHours` on success; sale/disposal/removal handlers pass the engine result through without extra pricing. |
| Engine mutation | `pruneBlock` (clears `frostInjuryPct`), `thinFruit` (resets `cropLoadPct`), `harvestBlock` (new lot, no double), `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock`. |
| Scheduler / Night caller | none; all recoveries are synchronous. |
| Persisted state | stamps, lot removal, ledger, structure removal, history row. |
| Observation / alert | alerts drop once the stamp is written; `get_perennial_status` shows updated load and salvage. |
| Recovery action | paid prune/thin/harvest/sell/remove; disposal for refused lots. |
| Buyer / disposal gate | `FRUIT_REFUSED_GRADES` refusal; `lienSaleGuard` on sell/remove only; paid disposal 2,500¢. |
| Ledger / NAV settlement | one posting per action; cash from `accountBalanceCents`. |
| Exact source symbol | `pruneBlock:543–562`, `thinFruit:588–608`, `applyBlockWork`, `disposePerennialFruitLot:1257–1318`, `FRUIT_DISPOSAL_COST_CENTS = 2_500`, `removeBlock`. |
| Evidence class | source-verified. |

## Cost / residual-damage reconciliation (40 ac)

| Recovery | Charge | Residual damage |
|---|---|---|
| `prune_perennial_block` in window | 960,000¢ labour + 2 owner hours | Clears frost injury; **does not** erase yield history, prior skipped years, age or overload load. A missed-prune season cannot be re-entered once the window closes. |
| `thin_perennial_fruit {cropLoadPct:65}` | 1,280,000¢ labour + 2 hours | Resets load to target for that year only; no benefit if load was already 65 (F8); cannot be repeated in the same year. |
| `harvest_perennial_block` | 3 owner hours, no direct cash | One lot at persisted quality; a second call `ALREADY_HARVESTED`; the year's real record stays in history. |
| `sell_perennial_fruit` | no fee; cash = `lot.valueCents` | `consumeInventoryQuantity` removes the lot; refused grade never settles; liened lot refused until release. |
| `disposePerennialFruitLot` (refused lot) | 2,500¢ to `losses` + cash credit | Lot removed; no revenue; **no lien check** (F13). |
| `remove_perennial_block` | 2 owner hours; salvage = worn `resaleValueCents` | Structure deleted; block removed; `fieldHistory` disease row retained; `lastPerennialRemovalYearIndex` set; no re-establishment in same year. |
| Bypass via post-harvest `process_harvest_lot` | line labour/energy + 18%/22% premium | **Defect F1:** refused/low-grade apple lot becomes `FRUIT-...-GRADED` grade `A` at premium and settles; refusal and 0.65 factor erased. |

## Bounded-once proofs

- Prune: season stamp guard (wrap-aware); thin: `lastThinYearIndex` guard; harvest: field-level
  `lastPerennialHarvestYearIndex` + real-year history + `DUPLICATE_LOT` guard; sale: lot removal via
  `consumeInventoryQuantity` (second call `NO_SUCH_LOT`); disposal: same lot removal (second call
  `NO_SUCH_LOT`); removal: block/structure absence guard (`NO_PERENNIAL_BLOCK`/`UNKNOWN_STRUCTURE`).
- No recovery tool accepts a caller grade, price, bearing flag, `fruitSaleBasis`, condition or
  resale override: `sellPerennialFruitLot` derives `priceCentsPerUnit = round(valueCents/quantity)`
  from the lot and rejects non-instant basis, and `removeBlock` derives salvage from
  `structure.resaleValueCents`.

Positive regression (P2): lien released → `sell_perennial_fruit` posts exactly one `cash`/`crop_sales`
line, lot consumed; `remove_perennial_block` posts one `cash`/`equipment` salvage line at worn basis
and releases the structure exactly once; a second removal returns `NO_PERENNIAL_BLOCK`.
Negative regression (N7): a `sample` lot at `sell_perennial_fruit` returns `QUALITY_REFUSED` with no
cash/inventory change; at donation/processing/forced-sale it is disposed for 2,500¢ with no revenue;
`process_harvest_lot` on the same lot is **expected to be refused** by the fix for F1 but currently
succeeds — this is the failing negative regression that defines F1.
