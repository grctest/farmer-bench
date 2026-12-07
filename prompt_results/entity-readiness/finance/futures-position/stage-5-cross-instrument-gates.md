# Stage 5 - Cross-instrument gates

## Evidence matrix

| Gate | Applies to a futures position? | Source | Evidence |
|---|---|---|---|
| `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE` | No asset sale occurs when opening, depositing or closing a futures position; margin cash is not pledged collateral | `engine/lender.ts:815-825`; 17 sale call sites (see collateral-lien audit) | source-verified |
| Covenant checks (`COVENANT_CHECK_DAY = 306`, thresholds) | Indirect: margin cash and margin asset affect NAV/working capital read by covenants | `engine/lender.ts:76-100`, `:469-526`; `tools/registry/finance.ts:240` | source-verified |
| Insurance-maintained | No futures-specific requirement | `engine/lender.ts:512-517` | source-verified |

## Trace

Futures has no sale outlet, so a pledged-lien gate cannot be bypassed through it. The nearest cross-instrument seams are (a) margin cash reducing spendable cash, (b) the margin ledger asset counted in NAV (`scoring.ts:611`, `market-system.ts:1349-1351`), and (c) covenant evaluation at the published review dates. None of these is a caller-forgeable label.

## Stage verdict

**Fully functional (not applicable).** No futures outlet bypasses the lien, covenant or insurance gates; the adjacent NAV/covenant seams are state-derived.
