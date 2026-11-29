# Stage 8: Sale and outlet gates — `strawberry`

Verdict: **Partially functional (reporting mismatch)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| catalog-independent pricing | `perennial-blocks.ts#sellPerennialFruitLot:555-645` | source-verified | PASS |
| lien guard | `perennial-blocks.ts:586-589`; `lender.ts#lienSaleGuard` | source-verified | PASS |
| single posting + provisional echo | `perennial-blocks.ts:602-642` | source-verified | PASS |
| disclosed price vs cash | `perennial-blocks.ts:590` vs `:598` | source-verified | WARN — ST-02 |

**Trace/analysis:** `sell_perennial_fruit` is the only fruit outlet; the handler takes only `lotId`/`lot_id` (`tools/registry/perennial-blocks.ts:376-392`) so no caller price enters. Sale echoes `provisional`/`provisionalConstantId` (`:637-642`). ST-02: disclosed rounded unit price × quantity may differ from posted `lot.valueCents`; cash posts once. The provisional tag is carried but no discount is applied (ST-01).
