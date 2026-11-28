# Stage 02 — Bunch revenue by grade

Verify each cut's revenue settles from persisted grade and bunch count with a caller-proof price and no oilseed leak. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Price authority | market-sale-paths.ts `settledLotPriceCents`; grade-discounts.ts:21 `GRADE_DISCOUNTS` | source-verified | state-derived |
| Settlement ticket | elevator.ts `buildSettlementTicket` | source-verified | live |
| Florist outlets | markets.json:91 `florist_direct` (capacity_unit `bunch`); tools/registry/market-channels.ts:463-532 enforces unit/grade | source-verified | caller-proof |
| Bushel block | `bushelOnlyLotBlock` rejects oilseed bushel revenue at florist channels | source-verified | present |

## End-to-end trace

- **Exposed**: `sell_spot`/`sell_direct`/`sell_product`/contract outlets
- **Reachable**: graded bunch lot required
- **Executed**: settlement from persisted grade and count
- **Effective**: grade a>b>c>cull honored; caller price rejected
- **Observable**: settlement ticket reports grade
- **Settled / durable**: receivable/cash posted once
- **Repeatable**: but no per-cut aggregation (FBE-02)

## Verdict

Partially functional — outlet pricing is sound, per-cut aggregation is absent. Finding: FBE-02 (High).
