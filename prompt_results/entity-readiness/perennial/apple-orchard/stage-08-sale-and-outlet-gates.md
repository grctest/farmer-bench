# Stage 8 — Sale and outlet gates — Apple orchard block

Verdict: **Fully functional (source-verified)**. Entity: `apple`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Handler | `sellPerennialFruitLot` (`engine/perennial-blocks.ts:555-645`) rejects unknown/non-perennial/zero-quantity lots (`NO_SUCH_LOT`) and applies `lienSaleGuard` (`SALE_REQUIRES_LIEN_RELEASE`, `:586-589`). | source-verified |
| Price authority | `priceCentsPerUnit = round(lot.valueCents / lot.quantity)` (`:590`); no caller quote argument in the tool (`tools/registry/perennial-blocks.ts:376-392`). | source-verified |
| Settlement | One `cash` debit / `crop_sales` credit; inventory consumed via `consumeInventoryQuantity` (`:602-629`). | source-verified |
| Other outlets | Spot sale requires a catalog market price that fruit ids do not have; no bypass outlet accepts the lot without the same guards. | source-verified |
| Money mint | Caller-supplied price impossible through public tools; only recorded book value settles. | source-verified |
| Disclosure note | Disclosed unit price × quantity may differ from posted `lot.valueCents` for non-divisible values (apple/cherry/strawberry family finding CH-02/ST-02); cash still posts once, no mint. | source-verified |

Findings: none specific to apple (shared fractional-price note tracked in cherry/strawberry entities). Anchors: `perennial-blocks.ts#sellPerennialFruitLot`, `#lienSaleGuard`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.
