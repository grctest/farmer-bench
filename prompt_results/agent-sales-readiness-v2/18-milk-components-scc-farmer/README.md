# Audit 18 — The milk-components-SCC farmer

Persona: a 365-day component-driven dairy agent that manages herd health to lower SCC, tracks butterfat/protein, protects the cold chain, and reconciles the milk check against grade and spoilage. Scope: component-to-cash transmission only.

**Re-run verdict (current source): components, SCC, grade label and spoilage are LIVE at settlement.** The suspected dead seam is false: `sccPriceAdjustmentCentsPerCwt` is inside `milkSettlementMultiplier`, which is applied to payable cash; spoilage reduces revenue and a full cold-chain break rejects the sale. Residual findings are observation/API clarity, not money flow.

Design baseline: `lat.md/livestock.md`, `lat.md/enterprise-economics.md`, `lat.md/environmental-systems.md`, all non-test `lat.md/*.md` docs and `README.md`.

## Stage index
- [Stage 1 — Orientation](stage-1-orientation.md) · [Stage 2 — Component pricing](stage-2-component-pricing.md) · [Stage 3 — SCC adjustment](stage-3-scc-adjustment.md) · [Stage 4 — Milk grade](stage-4-milk-grade.md)
- [Stage 5 — Spoilage](stage-5-spoilage.md) · [Stage 6 — Product sale](stage-6-product-sale.md) · [Stage 7 — Milk and block](stage-7-milk-and-block.md) · [Stage 8 — Settlement and evidence](stage-8-settlement-and-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Top findings (current)
| ID | Severity | Summary | Evidence |
|---|---|---|---|
| F18-01 | Medium | `milkGrade` labels the same `netMultiplier` already paid, not a second price. | source-verified |
| F18-02 | Medium | No payable dairy sale slice in `buildObservation`; components live in a separate read tool. | source-verified |
| F18-03 | Low | `sellLivestockProduct` is internal; the public tool is `sell_product`. | source-verified |
| F18-04 | Low | Three distinct spoilage/dump paths lack named receipt lines. | source-verified |

## Now-fixed / verified-live since the prior audit
- **"SCC adjustment never reaches `milkSettlementMultiplier`" seam: FALSE.** `dairy-operations.ts:640` calls `sccPriceAdjustmentCentsPerCwt` (`calibrated-livestock.ts:204`) inside `milkSettlementMultiplier` (`:614-657`), and `registry-livestock-sales.ts:986-990` applies `netMultiplier` to cash. [source-verified]
- **Component pricing is live:** `milkComponentPricing` (`dairy-operations.ts:727-769`) is called on the sale path (`registry-livestock-sales.ts:947`) and in `registry-livestock.ts:1343`. [source-verified]
- **Committed artifact** `tests/unit/observation-completeness-sales.test.ts:53-73` asserts authoritative quote parity; reference lens shows real cash delta (stage 8). [committed-artifact]

## Evidence boundary
S = source-verified, R = runtime-probed, A = committed-artifact. No fresh 365-day `--seed 1` dispatcher probe; the published reference year uses seed 3.
