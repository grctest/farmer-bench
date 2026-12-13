# Biogas-revenue farmer audit (prompt 55)

Narrow sales lens: herd-size and power-gated digester, flat annual biogas revenue, digestate returned to soil. The question is whether this loop is exposed, reachable and functional through the public tool surface over a 365-day season.

Source-only run per `_rerun/RULES.md`: no app, dispatcher probe or model provider was executed. Runtime lines are marked *not re-probed*. Findings cite file/symbol pairs and live-caller chains.

## Verdict

**Works with findings.** The digester loop is real: `build_digester` gates on herd head and `powerAvailable`, books real capital and a decommission payable; `settle_biogas_revenue` posts once-per-year cash and digestate inventory; `apply_digestate` mutates soil nitrogen and residue; `retire_enterprise target=digester` realizes the 60% resale share and discharges the payable. Gaps are around feedstock accounting and reporting, not an absent settlement.

Severity counts: **0 high, 2 medium, 4 low** (plus 1 informational).

## Stage documents

| Stage | Document |
| --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) |
| 2 Build gate | [stage-02-build-gate.md](stage-02-build-gate.md) |
| 3 Feedstock | [stage-03-feedstock.md](stage-03-feedstock.md) |
| 4 Revenue | [stage-04-revenue.md](stage-04-revenue.md) |
| 5 Resale share | [stage-05-resale-share.md](stage-05-resale-share.md) |
| 6 Digestate | [stage-06-digestate.md](stage-06-digestate.md) |
| 7 Tools and price | [stage-07-tools-and-price.md](stage-07-tools-and-price.md) |
| 8 Settlement and evidence | [stage-08-settlement-evidence.md](stage-08-settlement-evidence.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Grounding

Design docs: `README.md`, `lat.md/enterprise-economics.md` (diversified energy enterprises), `lat.md/environmental-systems.md#Manure storage and valorization`, `lat.md/land-water.md#Farm utilities`. Source roots: `src/farmbench/engine/diversified-enterprises.ts`, `src/farmbench/engine/power-system.ts`, `src/farmbench/tools/registry/diversification.ts`, `src/farmbench/engine/observe*.ts`, `src/farmbench/engine/profit-opportunities.ts`.
