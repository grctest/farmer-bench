# 12 — Failure modes and recovery

**Verdict:** Partially functional (source-verified): every guard is specific and non-destructive, but the over-capacity and unheld-decay guards leave the loop stuck.

## Guard matrix

| Guard | Trigger | Result | Side effects | Next enabling tool | Class |
|---|---|---|---|---|---|
| Insufficient cash | cash < 400,000 at `build_structure` | `INSUFFICIENT_CASH` | state unchanged | `borrow_operating_line` | source-verified |
| Duplicate build | cooler or `flower_cooler_asset` exists | `DUPLICATE_STRUCTURE` | state unchanged | — | source-verified |
| Blocked placement | failed drainage asset on the chosen field / unknown field | `FIELD_BLOCKED_BY_*` / `UNKNOWN_FIELD` | state unchanged | `repair_infrastructure_asset` | source-verified |
| Missing cooler | harvest completion / `hold_flowers` / sale | `COOLING_REQUIRED` | harvest order re-queued, stand intact; sale no cash | `build_structure` | source-verified |
| Failed cooler | `asset.failed` or condition ≤ 20 | `COOLING_REQUIRED` | same as above; decay ×1.25 at Night | `repair_structure` / `repair_infrastructure_asset` | source-verified |
| Over-capacity entry | whole lot > remaining bunches | `COOLER_FULL` with capacity detail | state unchanged; lot not stored | `sell_product` (wrong, FC-M2) | source-verified |
| Out-of-band hold / wrong unit | non-ornamental lot, non-positive quantity | `NON_ORNAMENTAL_LOT` / `INVALID_QUANTITY` | state unchanged | `manage_storage action=hold_flowers` | source-verified |
| Cull sale | `persistedFlowerSaleGrade === 'cull'` at florist outlet | `QUALITY_REFUSED` | no cash | `sell_direct` | source-verified |
| Weather / flood | storm event, active flood night | condition down (flood cold-store ×0.5 / protection 0.5), failure at ≤20 | resale re-derived | `repair_structure` | source-verified |
| Repair on healthy asset | condition 100 / not failed | no-op | no ledger entry | — | source-verified |
| Stale structure after disposal | `sell_structure` while holding inventory | `PRECONDITION_FAILED` (`manage_storage`) | structure kept | `manage_storage` | source-verified |
| Stale reference | `dispose_infrastructure_asset` with linked structure | `PRECONDITION_FAILED` | asset kept | `sell_structure` | source-verified |
| Retry / replay | repeat hold or repeat operating cost | once-key / `alreadyHeld` skip | no double charge | — | source-verified |

## Findings from this stage

- **FC-H1 (High):** over-capacity is only a refusal; a field-sized lot has no recovery path (no split, no partial hold, no second cooler). Bunches are not lost, but they can never reach a florist outlet.
- **FC-M3 (Medium):** a second cooler cannot be built; the refusal has no enabling path.
- **FC-L1 (Low):** a failed cooler still bills the daily 1,710 c operating cost, so failure costs an extra charge with no disclosed fix.

No path found that mints cash, duplicates the asset, half-applies cooling, or strands bunches destructively; the stranded-bunch case above is the one genuine dead end.
