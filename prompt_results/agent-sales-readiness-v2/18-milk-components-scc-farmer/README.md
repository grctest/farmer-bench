# Audit 18 — The milk-components-SCC farmer

Persona: fixed-seed (`--seed 1`) 365-day component-driven dairy agent. It manages herd health to lower SCC, tracks butterfat and protein, protects the cold chain, and reconciles the milk check against grade and spoilage. Scope: component-to-cash transmission only.

**Verdict: components, SCC, grade label and spoilage are LIVE at settlement.** The suspected dead seam is false: `sccPriceAdjustmentCentsPerCwt` is inside `milkSettlementMultiplier`, which is applied to payable cash. The residual gaps are observation/API clarity, not money flow.

Design baseline: `lat.md/livestock.md#Dairy and processing`, `lat.md/enterprise-economics.md`, `lat.md/environmental-systems.md`, all non-test `lat.md/*.md` docs and `README.md`.

## Stage index
- [Stage 1 — Orientation](stage-1-orientation.md) · [Stage 2 — Component pricing](stage-2-component-pricing.md) · [Stage 3 — SCC adjustment](stage-3-scc-adjustment.md) · [Stage 4 — Milk grade](stage-4-milk-grade.md)
- [Stage 5 — Spoilage](stage-5-spoilage.md) · [Stage 6 — Product sale](stage-6-product-sale.md) · [Stage 7 — Milk and block](stage-7-milk-and-block.md) · [Stage 8 — Settlement and evidence](stage-8-settlement-and-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Top findings
| ID | Severity | Summary |
|---|---|---|
| F18-01 | Medium | `milkGrade` is a label over the component multiplier, not a second price adjustment. |
| F18-02 | Medium | Build-observation sales slices expose no SCC tier/grade; herd view has components only. |
| F18-03 | Low | `sellLivestockProduct` is an internal function; the public tool is `sell_product`. |
| F18-04 | Low | Cold-chain spoilage and dump are real cash deductions with distinct codes. |

