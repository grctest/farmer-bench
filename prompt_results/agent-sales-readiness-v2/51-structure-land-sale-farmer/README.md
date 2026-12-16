# 51 - The structure-land-sale farmer

Audit of the structure-sale and land-sale lens: structure resale settlement, parcel sale under a growing-crop block, gain and closing costs.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention.

## Verdict

Works: both `sell_structure` and `sell_land` are registered, reachable and settle real cash; the growing-crop block is an explicit `PRECONDITION_FAILED` naming `terminate_crop`/`harvest_field`, not a silent skip; capital gain and closing costs feed the ledger; the structures NAV bucket is realizable through the sale tool. Two Medium gaps: `sell_land` removes fields without clearing structures or other field-bound enterprise seams, and a loss sale leaves the unrecovered basis in the land account with no disposal loss.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Structure sale | [stage-2-structure-sale.md](stage-2-structure-sale.md) | works |
| 3 Land sale tool | [stage-3-land-sale-tool.md](stage-3-land-sale-tool.md) | works |
| 4 Growing-crop block | [stage-4-growing-crop-block.md](stage-4-growing-crop-block.md) | works (by design) |
| 5 Gain and costs | [stage-5-gain-and-costs.md](stage-5-gain-and-costs.md) | works (loss basis gap) |
| 6 NAV aggregation | [stage-6-nav-aggregation.md](stage-6-nav-aggregation.md) | works |
| 7 Settlement ticket | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) | works |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
