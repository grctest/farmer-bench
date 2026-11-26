# Stage 03 — Hauling, composting and land return — manure lagoon

Gate classification: **Executed Pass; Effective Partial (F-02, F-03, F-11, F-12)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: catalog price 2¢/kg, 1.2¢/kg provisional | `catalog/data/products/livestock.json` (`manure`); `manure-storage.ts:470`, `tools/registry/manure-storage.ts:103-110` |
| source-verified: freight from payload constant, integer kg | `manure-storage.ts:57`, `:503-524`; `elevator.ts#freightCostCents:79` |
| source-verified: compost constants and soil delegation | `manure-storage.ts:50-54`, `:574-714`; `soil-amendments.ts#applySoilAmendment:99-160` |
| source-verified: haul cap 24 | `manure-storage.ts:55`, `:500-502` |
| source-verified: second cash posting on lot sale | `tools/registry/manure.ts#sellBulkLot:104-116` |

## Full implementation trace

Public tool/action: `manage_manure action:haul|sell|pile|turn|apply`; `apply_manure`; `sell_bulk_lot`.

Schema/registration: three registry entries (orders 19, 19.1, 19.2); closed schema artifact covers all aliases.

Availability: M/A/E; haul/pile require facility inventory; turn/apply require windrow; no work-order binding.

Handler → engine mutation: `haulManure` floors kg, charges freight, optionally credits revenue and mints an integer kg lot; `buildCompostPile` moves feedstock to a windrow at zero cost; `turnCompost` requires ≥7 days between turns; `applyFinishedCompost` requires `cured`, calls `applySoilAmendment` (compost 4200¢/acre) plus `applyNutrients` with a hardcoded `beef_cow_calf` profile at `COMPOST_FINISHED_SHARE`, then deletes the windrow.

Scheduler/Night: only curing happens at Night (`finance-system.ts:147`).

Observation/alert: status windrow fields; `manure:cured:<id>` alert.

Ledger/NAV/settlement: haul posts once; `sell_bulk_lot` posts a second uncosted cash credit (F-02).

Invariants: haul 24 / windrow 12 caps; windrow facility reference must exist.

Evidence class: source-verified; no runtime probe.

## Conclusion

Lagoon mass reaches fields and cash moves, but the two sale postings and the double application drawdown prevent a clean mass/cash reconciliation. Finished-compost nutrients ignore the feedstock species and `applyFinishedCompost` has no setback or winter check.
