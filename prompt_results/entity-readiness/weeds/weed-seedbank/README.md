# Weed seedbank — entity readiness audit

Entity: `weed seedbank` (0–1 soil seedbank that grows, is controlled and is suppressed by cover).
Fixed evidence setup: seed **42**, **current ruleset**, opening scenario **standard diversified farm**, horizon **365 days**. No dispatcher probe was authorized, so runtime behaviour is **not re-probed**.

## Overall verdict: Partially functional

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (re-verified; verdict unchanged).

- **Technical support: supported.** The seedbank is a real persisted field quantity (`FieldState.weedSeedbank`) with a bounded invariant, a Night-loop writer, control writers from mechanical and spray passes, a yield read and status/alerts. One ladder seam is incomplete (herbicide rung unreachable from the `weed` work order).
- **Economic result: not verifiable from source.** Costs and yield effects are wired (`WEED_TOOL_ECONOMICS`, `soilMemoryYieldFactor`, Night charge settlement) but no fixed-seed reconciliation was run and none is committed.

### Enhancement pass

Every finding was re-derived from current source: **confirmed 4 / corrected 0 / invalidated 0 / new 0**. WS-02's proposed fix was improved: the `controlled` branch is not scaled by `days`, so wiring it into the per-tick loop would apply 4× the daily control. No runtime probe was performed; see [verification.md](verification.md).

## Stage documents
- [stage-1-2-identity-dynamics.md](stage-1-2-identity-dynamics.md) — identity/state and live dynamics.
- [stage-3-4-advisory-control-economics.md](stage-3-4-advisory-control-economics.md) — advisory separation, control decision and economics.
- [stage-5-6-persistence-observation.md](stage-5-6-persistence-observation.md) — cross-season persistence and observation/alerts.
- [stage-7-8-failure-profit.md](stage-7-8-failure-profit.md) — failure modes, invariants, repeatability and profit.

## Other files
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — what was verified, how, and what could not be.

Finding summary: **Critical 0 · High 0 · Medium 1 · Low 3.**
