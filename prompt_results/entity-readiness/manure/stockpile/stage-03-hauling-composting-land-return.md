# Stage 03 — Hauling, composting and land return — manure stockpile

Gate classification: **Executed Pass; Effective Partial (F-02, F-03, F-11, F-12)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: catalog price authority 2¢/kg, fallback 1.2¢/kg | `catalog/data/products/livestock.json`; `manure-storage.ts:470`, `tools/registry/manure-storage.ts:103-110` |
| source-verified: freight + integer kg + 24-haul cap | `manure-storage.ts:57`, `:500-524`; `elevator.ts:79` |
| source-verified: compost constants + soil delegation | `manure-storage.ts:50-54`, `:574-714`; `soil-amendments.ts#applySoilAmendment:99-160` |
| source-verified: duplicate cash posting on resale | `tools/registry/manure.ts#sellBulkLot:104-116` |

## Full implementation trace

Public tool/action: `manage_manure action:haul|sell|pile|turn|apply`; `apply_manure`; `sell_bulk_lot`.

Schema/registration: orders 19/19.1/19.2; closed schema artifact covers all aliases.

Availability: M/A/E; facility/windrow inventory required; no work order binding.

Handler → engine mutation: `haulManure` floors kg, charges freight, credits revenue on sell and mints a lot; `buildCompostPile` transfers feedstock to a zero-cost windrow; `turnCompost` enforces 7-day spacing; `applyFinishedCompost` requires `cured`, calls `applySoilAmendment` plus `calculateManureNutrients` with hardcoded beef profile and removes the windrow.

Scheduler/Night: curing at `finance-system.ts:147` only.

Observation/alert: status windrow fields; cured alert.

Ledger/NAV/settlement: haul posts once; lot resale posts a second uncosted cash credit (F-02).

Invariants: 24/12 caps; windrow facility reference checked.

Evidence class: source-verified; no runtime probe.

## Conclusion

Stockpile mass reaches fields and cash moves, but the double-sale credit and double application drawdown prevent clean reconciliation; finished compost ignores feedstock species and setback/winter gates.
