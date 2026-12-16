# Reputation-as-collateral farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/114-reputation-as-collateral-farmer.md`.

## Recorded setup

- Seed: `114`; ruleset `realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks; livestock detail `individual`.
- Runtime: **not re-probed** - no dispatcher run, no provider, no test suite.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Partially functional**. Standing is state-derived and priced at the elevator and in several fees, but only the vet consultation fee is standing-scaled and a score-band buyer blacklist has no remediation.
- Economic result: **Not established** (no runtime evidence).

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Score authority | [stage-1-score-authority.md](stage-1-score-authority.md) | Fully functional |
| 2 Elevator terms | [stage-2-elevator-terms.md](stage-2-elevator-terms.md) | Fully functional |
| 3 Service fees | [stage-3-service-fees.md](stage-3-service-fees.md) | Partially functional |
| 4 Buyer block | [stage-4-buyer-block.md](stage-4-buyer-block.md) | Partially functional |
| 5 Default memory | [stage-5-default-memory.md](stage-5-default-memory.md) | Fully functional |
| - | [findings-and-fixes.md](findings-and-fixes.md) | 2 Medium |
| - | [verification.md](verification.md) | Symbols checked and limits |
