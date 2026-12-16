# Risk-first insurance farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/16-risk-first-insurance-farmer.md`.

## Recorded setup

- Seed: `16`; ruleset `realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks; livestock detail `individual`.
- Persona: defensive - insurance, timely claims/appeals, disaster aid, incidents, upkeep/debt, payable wall, solvency.
- Runtime: **not re-probed** - no dispatcher run, no provider, no test suite.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Partially functional**. Every named authority is live, but two gates are not agent-operable/state-consistent: non-crop underwriter inspection has no caller, and an escalated incident resets to `open`.
- Economic result: **Not established** - solvency over a fixed-seed year is not shown by source.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Coverage | [stage-2-coverage.md](stage-2-coverage.md) | Partially functional |
| 3 Prevention and obligations | [stage-3-prevention-obligations.md](stage-3-prevention-obligations.md) | Fully functional |
| 4 Incident response | [stage-4-incident-response.md](stage-4-incident-response.md) | Partially functional |
| 5 Claims and aid | [stage-5-claims-aid.md](stage-5-claims-aid.md) | Fully functional |
| 6 Settlement and solvency | [stage-6-settlement-solvency.md](stage-6-settlement-solvency.md) | Fully functional |
| 7 Outcome and repeatability | [stage-7-outcome-repeatability.md](stage-7-outcome-repeatability.md) | Technically supported; economics not established |
| - | [findings-and-fixes.md](findings-and-fixes.md) | 2 Medium |
| - | [verification.md](verification.md) | Symbols checked and limits |
