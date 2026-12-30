# Gate 7 — Recoverable at real cost

**Verdict: Pass with one gap (source-verified).** Recovery actions are reachable, charged once and bounded; each retains residual history, and none restores full value for free. The gap is the lack of a directly disclosed disposal tool for a refused lot (F-01).

| Recovery | Public path | Cost | Bounded/once | Residual retained |
|---|---|---|---|---|
| Prune (clears frost injury) | `prune_perennial_block` in dormant window | 120,000¢ per 10 ac (`pruneCostCentsPerAcre × acres`) posted to `labor`/`cash`; 2 owner hours | season stamp `lastPruneSeasonStartYear` blocks a second prune in the same season; duplicate returns `PRECONDITION_FAILED` | `lastPruneYearIndex`, prior-year yield history and any earlier injury year remain |
| Thin to target | `thin_perennial_fruit` | 180,000¢ per 10 ac; 2 owner hours | `lastThinYearIndex === yearIndex` blocks a repeat | prior load only overwritten; no rebuild of a missed year |
| Harvest | `harvest_perennial_block` | 3 owner hours; no fee ledger posting | one real yield row/year (`lastPerennialHarvestYearIndex`), lot id unique | one lot; cannot re-harvest same year (`ALREADY_HARVESTED`); `DUPLICATE_LOT` mapped to `PRECONDITION_FAILED` |
| Sell | `sell_perennial_fruit` | no cost; 0 owner hours | lot removed by `consumeInventoryQuantity`; second call `NO_SUCH_LOT` | quality/lien/refusal truth was settled at the same figure |
| Remove | `remove_perennial_block` | 2 owner hours; salvage = worn `structure.resaleValueCents` | structure removed; `lastPerennialRemovalYearIndex` blocks same-year re-establish | `fieldHistory` row persists; salvage cannot recover undepreciated cost after wear |
| Dispose (refused lot) | via refusal branches of `donate` / `sell_direct` / forced-sale; direct tool absent (F-01) | 2,500¢ flat posted `losses`/`cash` | lot removed; second attempt `NO_SUCH_LOT` | no revenue; 2,500¢ loss remains |

**No free recovery:**
- Warm/frost-damaged block injury is not healed by a read or a day rollover; only the paid prune inside the window clears it.
- A `sample`-grade lot cannot be regraded or sold; disposal is the only exit (and currently only via another outlet's refusal branch).
- `remove_perennial_block` cannot refund the establishment capital after a same-year harvest (`sameYearRemovalChargeCents = carriedSalvageCents` → salvage 0).

**Evidence:** source-verified.
