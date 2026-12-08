# Weed-tool ladder and resistance — entity readiness audit

Entity: `weed-tool ladder and resistance` (herbicide/weeder/hoe ladder and same-mode resistance).
Fixed evidence setup: seed **42**, **current ruleset**, opening scenario **standard diversified farm**, horizon **365 days**. No dispatcher probe was authorized, so runtime behaviour is **not re-probed**.

## Overall verdict: Partially functional

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (re-verified; verdict unchanged).

- **Technical support: partially supported.** Spray resistance is persisted through work-order history and gates spraying (`fieldMoaResistance` → `RESISTANCE_LIMIT`). But resistance is tracked in two disjoint stores (work-order spray history vs. the mechanical `field.weedResistance` stamp), the spatial path undercounts streaks, and the published multi-season projection has no production caller.
- **Economic result: not verifiable from source.** Ladder costs are wired; no fixed-seed reconciliation was run.

### Enhancement pass

Every finding was re-derived from current source: **confirmed 5 / corrected 0 / invalidated 0 / new 0**. No runtime probe was performed; work-order retention (WR-05) remains the one needs-runtime dependency. See [verification.md](verification.md).

## Stage documents
- [stage-1-2-identity-dynamics.md](stage-1-2-identity-dynamics.md)
- [stage-3-4-advisory-control-economics.md](stage-3-4-advisory-control-economics.md)
- [stage-5-6-persistence-observation.md](stage-5-6-persistence-observation.md)
- [stage-7-8-failure-profit.md](stage-7-8-failure-profit.md)

## Other files
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

Finding summary: **Critical 0 · High 0 · Medium 3 · Low 2.**
