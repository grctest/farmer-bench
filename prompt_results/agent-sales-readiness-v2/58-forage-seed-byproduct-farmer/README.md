# 58 - The forage-seed-byproduct farmer

Audit of the forage/seed/byproduct lens: hay priced by tested RFV, and whether seed has any revenue path at all.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention.

## Verdict

Works for hay: `sell_forage` is a registered, reachable tool that prices the stored lot from catalog price adjusted by tested RFV and spoilage, applies the standard lot gates, debits inventory and posts cash; the RFV lab result is a real valuation event. Seed has no revenue path (it is a cost-only input; `relicense_seed` only clears a licence breach for planting), and "byproduct" sales are the generic livestock-product/bulk-lot paths rather than a dedicated byproduct channel.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Storage | [stage-2-storage.md](stage-2-storage.md) | works |
| 3 RFV test | [stage-3-rfv-test.md](stage-3-rfv-test.md) | works |
| 4 Forage sale | [stage-4-forage-sale.md](stage-4-forage-sale.md) | works |
| 5 Seed path | [stage-5-seed-path.md](stage-5-seed-path.md) | dead/missing (buy-only) |
| 6 Byproduct path | [stage-6-byproduct-path.md](stage-6-byproduct-path.md) | works (generic path) |
| 7 Settlement ticket | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) | works |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
