# Non-crop-asset-insurance farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/115-non-crop-asset-insurance-farmer.md`.

## Recorded setup

- Seed: `115`; ruleset `realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks; livestock detail `individual`.
- Runtime: **not re-probed** - no dispatcher run, no provider, no test suite.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Partially functional**. Policy maths, claim once-keys, premium Night settlement and lapse denial are live; the underwriter-inspection gate has no tool or Night caller (INS-02).
- Economic result: **Not established** - whether a non-crop policy pays for itself over one year is not shown by source.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Policy authority | [stage-1-policy-authority.md](stage-1-policy-authority.md) | Fully functional |
| 2 Inspection | [stage-2-inspection.md](stage-2-inspection.md) | Partially functional (not agent-operable) |
| 3 Loss | [stage-3-loss.md](stage-3-loss.md) | Fully functional |
| 4 Claim | [stage-4-claim.md](stage-4-claim.md) | Fully functional |
| 5 Lapse | [stage-5-lapse.md](stage-5-lapse.md) | Fully functional |
| - | [findings-and-fixes.md](findings-and-fixes.md) | 1 Medium |
| - | [verification.md](verification.md) | Symbols checked and limits |
