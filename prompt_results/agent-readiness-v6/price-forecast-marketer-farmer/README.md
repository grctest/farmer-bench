# Price-forecast marketer farmer - FarmBench agentic readiness audit

Prompt: `prompts/scenario-prompts/44-price-forecast-marketer-farmer.md` (v6 contract).
Opening scenario: default starting farm, ruleset `realism_v1`, fixed seed (e.g. `--seed 1`), 365-day / 1,460-tick horizon. No runtime run was executed in this audit; runtime behavior is **not re-probed** (no dispatcher probe was authorized).

## Overall verdict

**Partially functional.**

- Technical support: the information, forecast, plan, market-rhythm and sale tools are registered, phase-accessible and wired to real handlers, but a forecast-retention mismatch crashes the next validated tick after the 401st submission, and forecast accuracy never feeds a farm decision.
- Economic viability: **not established**. The persona's edge (timing sales on forecast accuracy) has no settlement or scoring path; no fixed-seed accurate-vs-inaccurate lane exists.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Information | [stage-2-information.md](stage-2-information.md) | Partially functional |
| 3 Forecasts | [stage-3-forecasts.md](stage-3-forecasts.md) | Partially functional (Critical retention defect) |
| 4 Marketing plans | [stage-4-marketing-plans.md](stage-4-marketing-plans.md) | Partially functional |
| 5 Timing | [stage-5-timing.md](stage-5-timing.md) | Fully functional (mechanics only) |
| 6 Execution | [stage-6-execution.md](stage-6-execution.md) | Fully functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Reproducibility: [verification.md](verification.md).

## Evidence labels

Every claim is labeled **source-verified** (read from current `src/farmbench`), **committed-artifact** (prior report/artifact), **runtime-probed** (executed this audit), or **historical** (prior audit lead). This folder contains no runtime-probed claims.
