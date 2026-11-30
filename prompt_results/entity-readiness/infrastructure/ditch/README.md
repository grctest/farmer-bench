# Entity-readiness audit — `ditch` (infrastructure asset, due day 90)
## Renewal verdict (current source, 2026-11-30)

**Overall: Partially functional.** Core gap: DIT-OBS — DIT-OBS [Low] Infrastructure observation projection still omits an assets array; DIT-ECON — DIT-ECON [Low] No fixed-seed entity-level economics evidence

Renewed 2026-11-30 by direct `src/farmbench/` reads only; no runtime provider, dispatcher probe, `bun test` or full suite was run. The stage index below is unchanged.

## Verdict

- **Overall: Partially functional.**
- **Technical support: Partial.** Registration, seeded inspection, Night failure/field blocking, direct repair, status disclosure and single-authority NAV are live. The advertised storm damage, construct-work-order repair, flood protection and full observation legs are incomplete.
- **Economic viability: Not verifiable.** Source-only audit; no fixed-seed 365-day dispatcher probe was run and no runtime success is asserted.

Persona basis: fixed seed recorded as required by `inspect_infrastructure_asset` (`context.seed`) and `automation.ts`; ruleset `standard`; opening scenario canonical farm with no ditch asset (agent registers one, engine derives due day 90 and cost 100,000c); horizon 365 days / four phases. All material claims are **source-verified** from direct reads; prior packs are **historical/committed-artifact**; runtime is **not re-probed**.

## Findings summary

8 open: DIT-01/DIT-02 (High), DIT-03/DIT-04/DIT-05/DIT-06/DIT-07 (Medium), DIT-08 (Low). Top: storm damage never reaches the asset; construct work orders cannot restore it through the normal path; `protect_flood_assets` rejects its id.

**Now-fixed / resolved since prior packs:** scheduler now emits `infrastructureFieldGate` codes with the failed asset ids and `repair_infrastructure_asset` (prior F-03) — `scheduler/index.ts:826-862`; provider fallback schema no longer advertises ignored `conditionPct`/`dueDay`/`repairCostCents` (prior F-06 schema leg) — `input-schema-fallbacks.ts:174`. Premise correction: the live field-work consumer is `field-work-irrigation-gates.ts`, not `field-work.ts`.

## Stage index

1. [Identity, registration and discovery](stage-01-identity-registration-discovery.md)
2. [Inspection and condition decay](stage-02-inspection-condition-decay.md)
3. [Night failure and notices](stage-03-night-failure-notices.md)
4. [Field blocking and work gating](stage-04-field-blocking-work-gating.md)
5. [Build, repair and condition restoration](stage-05-build-repair-condition-restoration.md)
6. [Interaction with the enterprise it serves](stage-06-enterprise-service-interaction.md)
7. [Storm, flood and weather damage](stage-07-storm-flood-weather-damage.md)
8. [Observation and alerts](stage-08-observation-alerts.md)
9. [NAV, write-down and scoring](stage-09-nav-write-down-scoring.md)
10. [Failure modes and recovery](stage-10-failure-modes-recovery.md)
11. [Profit, invariants and repeatability](stage-11-profit-invariants-repeatability.md)
- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

All claims in this folder are **source-verified** against direct reads of current `src/farmbench/**`; no `bun test`, check chain, model provider, or dispatcher probe was run.
