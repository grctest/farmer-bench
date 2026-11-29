# Stage 8: Sale and outlet gates — `cherry`

Verdict: **Partially functional (reporting mismatch)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| catalog-independent pricing | `perennial-blocks.ts#sellPerennialFruitLot:555-645` | source-verified | PASS — no caller quote |
| lien guard | `perennial-blocks.ts:586-589`; `lender.ts#lienSaleGuard` | source-verified | PASS |
| single cash/crop_sales posting | `perennial-blocks.ts:602-614` | source-verified | PASS |
| disclosed price agrees with cash | `perennial-blocks.ts:590` vs `:598` | source-verified | WARN — CH-02 |

**Trace/analysis:** the only registered fruit outlet is `sell_perennial_fruit`; no other tool accepts a `FRUIT` lot. Handler accepts only `lotId`/`lot_id` (`tools/registry/perennial-blocks.ts:376-392`), so caller-supplied price is impossible; lot value is authoritative. `lienSaleGuard` refuses encumbered lots with `SALE_REQUIRES_LIEN_RELEASE`. CH-02: disclosed rounded unit price × quantity may differ from posted `lot.valueCents` for non-divisible values; cash posts once.
