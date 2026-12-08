# Herbicide carryover — entity readiness audit

Entity: `herbicide carryover` (soil residue that decays daily by organic matter).
Fixed evidence setup: seed **42**, **current ruleset**, opening scenario **standard diversified farm**, horizon **365 days**. No dispatcher probe was authorized, so runtime behaviour is **not re-probed**.

## Overall verdict: Partially functional

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (re-verified; verdict unchanged).

- **Technical support: supported.** Carryover is persisted (`FieldState.herbicideCarryover`), bounded, accrued on spray, decayed by a live soil helper, read by yield and by a real plant-back gate (`plant_field`), and observed. 
- **Economic result: not verifiable from source.** A yield penalty and plant-back delay exist (`soilMemoryYieldFactor`, `plant_field`), but no fixed-seed reconciliation was run.

### Enhancement pass

Every finding was re-derived from current source: **confirmed 4 / corrected 0 / invalidated 0 / new 1** (NEW-01: the plant-back clock keys on the last spray of any kind, not the last herbicide). No runtime probe was performed; see [verification.md](verification.md).

## Stage documents
- [stage-1-2-identity-dynamics.md](stage-1-2-identity-dynamics.md)
- [stage-3-4-advisory-control-economics.md](stage-3-4-advisory-control-economics.md)
- [stage-5-6-persistence-observation.md](stage-5-6-persistence-observation.md)
- [stage-7-8-failure-profit.md](stage-7-8-failure-profit.md)

## Other files
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

Finding summary: **Critical 0 · High 0 · Medium 1 · Low 4** (after the enhancement pass; originally Medium 1 · Low 3).
