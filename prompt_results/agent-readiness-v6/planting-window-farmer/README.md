# Planting-window farmer — audit index

Seed/ruleset/horizon for all claims: seed = not re-probed (no fixed-seed dispatcher run authorized/run); ruleset = single baseline mode (README: former realism_v1 physics now baseline, no `--ruleset`); opening scenario = not re-probed; horizon = 365 days. Evidence classes: source-verified (current source read), committed-artifact (README reference year), historical (prompt notes/prior IDs). Runtime NOT re-probed.

## Overall verdict: Partially functional
- Technical support: Partially functional — observing, whole-field planting, timing fitness, frost gate, insurance enroll/file/claim, flowering-heat and crusting/replant paths are source-live; queued-seed settlement, zoned-path parity, intended-day and replant-advice details are not.
- Economic viability (persona): Not established — no persona 365-day run was probed; committed reference (README) is scripted seeds 1–3 unprofitable (−23,045,970 / −27,508,202 / −16,597,981 cents), which does not prove or disprove this persona.

## Stages
1. [01-orientation.md](01-orientation.md) — Partially functional
2. [02-window-planning.md](02-window-planning.md) — Partially functional
3. [03-planting-execution.md](03-planting-execution.md) — Partially functional (High queued-seed finding)
4. [04-damage-and-replant.md](04-damage-and-replant.md) — Partially functional
5. [05-coverage-protection.md](05-coverage-protection.md) — Fully functional (source-verified gates; runtime not re-probed)
6. [06-heat-at-flowering.md](06-heat-at-flowering.md) — Partially functional
7. [07-profit.md](07-profit.md) — Not verifiable (economics)

## Findings/verification
- [findings-and-fixes.md](findings-and-fixes.md) — V28-01 fixed (whole-field), V28-02 fixed in handler (description drift remains); new findings ranked.
- [verification.md](verification.md) — manual trace inventory, symbols checked, no tests/scripts run.

Design docs read: named lat.md direct files (crops, weather, land-water, information-programs, finance-night, crop-operations, scheduler, tool-catalog, tool-plumbing, tool-domains, tools) + README/CHANGELOG. `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` do not exist as direct files (glob-verified).
