# Stage 5 — Grade truth

Does the oilseed lot's stored grade price the sale, with no ornamental flower grade leaking into the oil quote?

**Result: works.**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured.

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| Payable price uses the lot's effective grade and one shared discount table | `settledLotPriceCents` / `qualityAdjustedPriceCents` | src/farmbench/engine/market-sale-paths.ts:398-406, 474-549 | source-verified |
| Flower grades are a separate ladder from grain grades | `FLOWER_GRADES` | src/farmbench/engine/flower-contract.ts:33-39 | source-verified |
| One canonical grade-discount object is shared by every sale path | `GRADE_DISCOUNTS` alias | src/farmbench/engine/market-sale-paths.ts:368-369 | source-verified |
| Accepted-grade list gates channel entry (cull excluded from premium outlets) | `channelAcceptsGrade` | src/farmbench/engine/direct-channels.ts:63-73 | source-verified |

## Trace notes

The ornamental grade ladder (`florist_a/b/c/cull`) and the oilseed/grain grade ladder are distinct, and the unit gate in Stage 4 prevents a flower lot from reaching an oilseed outlet at all. The oilseed lot is priced from its own persisted grade through the single canonical discount table. No ornamental grade can reprice an oilseed lot.
