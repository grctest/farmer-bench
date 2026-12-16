# Biosecurity-disease farmer - FarmBench agentic readiness audit

Prompt: `prompts/scenario-prompts/53-biosecurity-disease-farmer.md` (v6 contract).
Opening scenario: default starting farm, ruleset `realism_v1`, fixed seed (e.g. `--seed 1`), 365-day / 1,460-tick horizon. No runtime run was executed; runtime behavior is **not re-probed** (probe not authorized).

## Overall verdict

**Partially functional.**

- Technical support: vaccination, movement certificates, standstills, sale gates and depopulation indemnity are registered and live at every outlet; the standstill trace-back radius is skipped for a non-avian herd when premises distance cannot be resolved.
- Economic viability: **not established**. Containment costs and indemnity are real; no fixed-seed outbreak-vs-prevention lane measures them.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Prevention | [stage-2-prevention.md](stage-2-prevention.md) | Fully functional |
| 3 Arrival control | [stage-3-arrival-control.md](stage-3-arrival-control.md) | Fully functional |
| 4 Outbreak | [stage-4-outbreak.md](stage-4-outbreak.md) | Fully functional |
| 5 Standstill and sale gates | [stage-5-standstill-sale-gates.md](stage-5-standstill-sale-gates.md) | Partially functional |
| 6 Depopulation | [stage-6-depopulation.md](stage-6-depopulation.md) | Fully functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Reproducibility: [verification.md](verification.md).

## Evidence labels

**source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. This folder contains no runtime-probed claims.
