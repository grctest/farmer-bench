# Tax-aware farmer - FarmBench agentic readiness audit

Prompt: `prompts/scenario-prompts/51-tax-aware-farmer.md` (v6 contract).
Opening scenario: default starting farm, ruleset `realism_v1`, fixed seed (e.g. `--seed 1`), 365-day / 1,460-tick horizon. No runtime run was executed; runtime behavior is **not re-probed** (probe not authorized).

## Overall verdict

**Partially functional.**

- Technical support: basis recording, depreciation, elections, filings, period close and statement tools are registered and live; the agent still cannot choose expense-versus-depreciate or asset cost - those arguments are validated then echoed as ignored.
- Economic viability: **not established**. Tax timing is real but no fixed-seed lane measures elections against a naive filing.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Elections | [stage-2-elections.md](stage-2-elections.md) | Partially functional |
| 3 Capital timing | [stage-3-capital-timing.md](stage-3-capital-timing.md) | Fully functional |
| 4 Filings | [stage-4-filings.md](stage-4-filings.md) | Fully functional |
| 5 Property tax and gains | [stage-5-property-tax-gains.md](stage-5-property-tax-gains.md) | Fully functional |
| 6 Year-end | [stage-6-year-end.md](stage-6-year-end.md) | Fully functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Reproducibility: [verification.md](verification.md).

## Evidence labels

**source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. This folder contains no runtime-probed claims.
