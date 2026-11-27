# Stage 03 — Hauling, composting and land return — waste duty

Gate classification: **Executed Pass for adjacent tools; Effective Partial (F-02, F-03, F-12)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: haul/compost/apply live | `manure-storage.ts:477-714`, `tools/registry/manure-storage.ts:98-191` |
| source-verified: catalog manure 2¢/kg, 1.2¢/kg provisional | `catalog/data/products/livestock.json`, `manure-storage.ts:470` |
| source-verified: finished compost constants 3/60/0.55 | `manure-storage.ts:50-52` |
| source-verified: `manage_manure sell` lot route double-pays | `tools/registry/manure.ts#sellBulkLot:104-116` |
| source-verified: waste duties have no haul/apply action | grep of `tools/registry/operations.ts` shows only collection/spill tools |

## Full implementation trace

Public tool/action: `collect_waste`, `manage_manure action:haul|sell|pile|turn|apply`, `apply_manure`, `sell_bulk_lot`.

Schema/registration: single entries; closed schemas cover aliases.

Availability: collection is a M/A/E attestation; haul/apply require facility inventory.

Handler → engine mutation: collection stamps pickup; haul sells/transfers facility mass; compost applies to soil; waste duty cost table is never consumed.

Scheduler/Night: inspection at Night; storage cure at Night.

Observation/alert: status + cured alerts.

Ledger/NAV/settlement: haul/amendment postings real; lot resale double-credit (F-02).

Invariants: storage/waste shape validated.

Evidence class: source-verified; no runtime probe.

## Conclusion

Land return is an adjacent storage capability, not a waste-duty mechanic. The waste duty itself never posts its published handling cost, so returning nutrients does not discharge a priced waste obligation.
