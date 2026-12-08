# Activated-domain invariants farmer audit

Lens: invariants, opportunities and night automations stay correct when the
real optional domains activate (farm, livestock, apiary, bees, machinery,
storage, manure, aquaculture).

## Overall verdict

**Partially functional (source-verified; runtime not re-probed).** Domain
activation is derived from live state and is surfaced in observations. The
invariant hub validates every real domain that can activate, and the profit
opportunity list is recomputed from state on every call. Domain-specific Night
advances run in their owning systems (manure, aquaculture, forage/predation,
apiary); `runNightAutomations` is the rule/asset seam and is not
domain-conditional by design. The remaining gaps are Low: the capability map
omits `farm` and `bees`, manure has no profit-opportunity entry, and manure
storage alone does not activate the manure domain.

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

## Enhancement pass

Re-verified against current source with no runtime probe: 2 confirmed, 1 corrected (10-F1 Medium -> Low; per-domain Night work is owned by the domain systems, so the proposed hooks are the wrong target), 0 invalidated, 1 new (manure storage does not activate the manure domain). Verdict: **Partially functional -> Partially functional** (label unchanged; it now rests only on Low-severity coverage gaps). See [findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary) and [verification.md](verification.md#enhancement-pass).
