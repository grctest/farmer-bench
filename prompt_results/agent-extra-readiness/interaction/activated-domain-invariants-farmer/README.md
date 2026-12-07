# Activated-domain invariants farmer audit

Lens: invariants, opportunities and night automations stay correct when the
real optional domains activate (farm, livestock, apiary, bees, machinery,
storage, manure, aquaculture).

## Overall verdict

**Partially functional (source-verified; runtime not re-probed).** Domain
activation is derived from live state and is surfaced in observations. The
invariant hub validates every real domain that can activate, and the profit
opportunity list is recomputed from state on every call. The gap is night
coverage: `runNightAutomations` is rule/asset driven and has no per-domain
branch, so several active domains (apiary, bees, manure, aquaculture) get no
domain-specific night effect inside that seam, and the capability map omits
`farm` and `bees`.

Technical result: activation, validation and opportunity refresh are wired.
Economic result: not assessed for profitability; this is a coverage audit.

## Index

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-domain-activation.md](stage-2-domain-activation.md)
- [stage-3-invariant-coverage.md](stage-3-invariant-coverage.md)
- [stage-4-opportunity-coverage.md](stage-4-opportunity-coverage.md)
- [stage-5-automation-coverage.md](stage-5-automation-coverage.md)
- [stage-6-domain-seam-matrix.md](stage-6-domain-seam-matrix.md)
- [stage-7-invisible-domain-check.md](stage-7-invisible-domain-check.md)
- [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime marked **not re-probed**.
