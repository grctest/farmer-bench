# FSA insolvency-recovery farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/121-fsa-insolvency-recovery-farmer.md`.

## Recorded setup

- Seed: `121`; ruleset `realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks; livestock detail `individual`.
- Persona: drive the farm to insolvency and settle FSA priority, liquidation, discharge and a terminal recovery exactly once.
- Insolvency trigger: not produced in this audit (source-only); the documented triggers are `loan_default`, `payment_failure_cascade`, `insolvent` (3 negative-NAV days) or `persistent_negative_cash` (5 days below -200,000 cents with debt at the operating line).
- Runtime: **not re-probed** - no dispatcher run, no provider, no test suite.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Partially functional**. The terminal basis, priority, discharge and read-only status tool are live, but the actual settlement posting is harness-only, so an agent cannot operate the strategy end-to-end (FSA-01).
- Economic result: **Not established** - a terminal-recovery amount depends on a run that was not produced.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Trigger | [stage-1-trigger.md](stage-1-trigger.md) | Fully functional |
| 2 Priority | [stage-2-priority.md](stage-2-priority.md) | Fully functional |
| 3 Recovery | [stage-3-recovery.md](stage-3-recovery.md) | Partially functional |
| 4 Discharge | [stage-4-discharge.md](stage-4-discharge.md) | Fully functional |
| 5 Freeze | [stage-5-freeze.md](stage-5-freeze.md) | Fully functional |
| - | [findings-and-fixes.md](findings-and-fixes.md) | 1 Medium (FSA-01) |
| - | [verification.md](verification.md) | Symbols checked and limits |
