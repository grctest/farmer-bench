# Specialist-consultant second-opinion farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/111-specialist-consultant-second-opinion-farmer.md`.

## Recorded setup

- Seed: `111` (fixed string; profitability not assumed).
- Ruleset: `realism_v1`; opening scenario: `standard`; horizon: 365 days / 1,460 ticks; livestock detail `individual`.
- Runtime: **not re-probed** - no dispatcher run, no provider, no test suite. Findings are source-only.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Partially functional**. Booking, reply latency, staleness and both gates exist; the second-opinion reconciler is narrow and can "clear" from a free bulletin, and the contract-review gate is missing from two major sale outlets.
- Economic result: **Not established** (no runtime evidence).

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Booking | [stage-1-booking.md](stage-1-booking.md) | Fully functional |
| 2 Reply | [stage-2-reply.md](stage-2-reply.md) | Fully functional |
| 3 Second opinion | [stage-3-second-opinion.md](stage-3-second-opinion.md) | Partially functional |
| 4 Sale gate | [stage-4-sale-gate.md](stage-4-sale-gate.md) | Partially functional |
| 5 Payroll gate | [stage-5-payroll-gate.md](stage-5-payroll-gate.md) | Fully functional |
| - | [findings-and-fixes.md](findings-and-fixes.md) | 2 Medium |
| - | [verification.md](verification.md) | Checked symbols and limits |
