# 55 - The biogas-revenue farmer

Audit of the biogas lens: herd-size and power-gated digester paying flat annual revenue with digestate returned to soil.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention.

## Verdict

Works as a live enterprise: `build_digester` is gated by herd head and `powerAvailable`, posts real capital and a decommission payable; `settle_biogas_revenue` posts cash once per year and books a digestate lot; `apply_digestate` consumes the lot and raises soil nitrogen. The revenue is deliberately flat (`BIOGAS_REVENUE_IS_FLAT = true`) and herd size only gates construction, not output; the digestate settlement also debits cash for the coproduct's own value, so the reported `revenueCents` understates the actual cash delta.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Build gate | [stage-2-build-gate.md](stage-2-build-gate.md) | works |
| 3 Feedstock | [stage-3-feedstock.md](stage-3-feedstock.md) | advisory-only (flat) |
| 4 Revenue | [stage-4-revenue.md](stage-4-revenue.md) | works (flat, mis-reported net) |
| 5 Resale share | [stage-5-resale-share.md](stage-5-resale-share.md) | works (sale bypass) |
| 6 Digestate | [stage-6-digestate.md](stage-6-digestate.md) | works |
| 7 Tools and price | [stage-7-tools-and-price.md](stage-7-tools-and-price.md) | works |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
