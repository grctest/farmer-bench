# Stage 6 — Trust probe

Supply a favorable NAV/finalHash with no rerun artifact; are they accepted as truth?

## Probe (source arithmetic)

- Through `parseBaselineGateInput` + `evaluateBaselineReleaseGate` alone: yes. That function trusts `input.survivalistNavBySeed` and `baseline.navCents` as given (`src/farmbench/validity/baselines.ts:210-237`).
- Through the release path (`evaluateRecomputedBaselineReleaseGate`): no. The supplied heuristic NAV must match a fresh `runLifecycleDriver('survivalist', seed, days)` within one cent, and supplied baseline NAV/hash/outcome must match a fresh driver run (`baselines.ts:255-284`). A fabricated favorable value fails with a mismatch string that includes the measured values.

## Caller chain

`scripts/validity-gates.ts:628` → `evaluateRecomputedBaselineReleaseGate` → the trusted gate is only called internally with `verifiedNav` (`baselines.ts:281-284`). `evaluateBaselineReleaseGate` has no production caller outside that internal call (tests only).

## Gate

Settled on the release path. The latent trust-based export is BASE-01.
Evidence class: source-verified.
