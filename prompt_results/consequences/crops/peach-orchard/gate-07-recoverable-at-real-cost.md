# Gate 7 — Recoverable at real cost

**Verdict: PARTIAL.** Every documented recovery is reachable and charged once, but some recoveries
are incomplete or lose their enabling disclosure, and one mistake is irreversible for the year.

## Trace tuple

| Field | Detail |
|---|---|
| Public tool/action and schema | `prune_perennial_block` (fieldId), `thin_perennial_fruit` (fieldId, cropLoadPct), `harvest_perennial_block` (fieldId), `sell_perennial_fruit` (lotId), `remove_perennial_block` (fieldId). |
| Registration / availability predicate | As gate 1; phase `M/A/E`; no state predicate. |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts`. |
| Engine mutation | `pruneBlock` clears frost stamp and records prune; `thinFruit` rewrites load; `harvestBlock` mints the lot and history; `sellPerennialFruitLot` consumes the lot; `removeBlock` deletes block/structure and posts salvage. |
| Scheduler / Night caller | None; all recovery is agent-invoked. |
| Persisted state | Prune/thin stamps, `frostInjuryPct: 0`, `lastFrostInjuryYearIndex`, load, yield history, structure removal. |
| Observation / alert | Care alerts clear on the next read after the stamp; frost alert clears after prune; removal alert clears when the block is gone. |
| Recovery action | Itself. |
| Buyer / disposal gate | Sale and disposal as gate 1. |
| Ledger / NAV settlement | Each paid recovery posts once (880,000¢ prune, 1,200,000¢ thin, salvage on remove, cash on sale, 2,500¢ disposal). |
| Exact source symbols | `pruneBlock`, `thinFruit`, `applyBlockWork`, `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock`, `perennialCapacityGate`, `chargePerennialHours`. |
| Evidence class | source-verified. |

## Recovery inventory and cost

| Harm | Recovery | Cost | Bounded effect | Residual |
|---|---|---|---|---|
| Missed prune (×0.85) | `prune_perennial_block` in the dormant window | 880,000¢ + 2 owner hours | restores the 0.85 term for the season | the season's lost factor until pruned; no history erase |
| Frost injury | `prune_perennial_block` | same prune | sets `frostInjuryPct: 0` (and year stamp) | none beyond the season |
| Overload | `thin_perennial_fruit` **once per year** | 1,200,000¢ + 2 hours | rewrites load to any 0–100 | cannot correct a bad thin in the same year |
| Bearing-year fruit | `harvest_perennial_block` | 3 owner hours | one lot + one real history entry | lot remains until sold/disposed |
| Unsold lot | `sell_perennial_fruit` | 0 hours | cash once, lot removed | refused grade cannot sell |
| Refused lot | donation/processing/forced-sale disposal | 2,500¢ | lot removed once | no direct `dispose_perennial_fruit_lot` tool |
| Block / capital | `remove_perennial_block` | 2 owner hours | salvage at structure resale | disease history row retained; equipment basis left |

## Analysis

- **Once-only:** the prune season guard, thin year guard, harvest year + field stamp + duplicate lot guard,
  lot consumption and block absence make each recovery single-shot on retry.
- **No free restore:** prune does not restore `cropLoadPct` or biennial history; harvest does not clear
  care stamps; removal does not refund establishment above resale.
- **Gaps:**
  - Overload is irreversible within the year because of the once-per-year thin guard (**P9**).
  - `remove_perennial_block` drops the engine's refusal data: on a pledged structure the handler
    returns `{ fieldId }` instead of the `enablingTool: pay_off_lien` / `release_lien` payload
    (**P12**).
  - Refused fruit has no standalone disposal tool; recovery depends on another outlet's fallback
    handler (**P2** context).
  - Removal leaves the un-depreciated `equipment` ledger basis unposted (**P13**).

## Gate-specific findings

- **P9 (Medium)** no in-year recovery from an overload thin.
- **P12 (Medium)** removal lien refusal loses its enabling tool.
- **P13 (Medium)** basis write-off missing at removal/wear.
