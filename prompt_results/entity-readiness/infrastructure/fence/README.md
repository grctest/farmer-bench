# Entity-readiness audit — `fence` (infrastructure asset, due day 140)
## Renewal verdict (current source, 2026-11-30)

**Overall: Partially functional.** Core gap: FEN-OBS — FEN-OBS [Low] Infrastructure observation projection still omits an assets array; FEN-ECON — FEN-ECON [Low] No fixed-seed entity-level economics evidence

Renewed 2026-11-30 by direct `src/farmbench/` reads only; no runtime provider, dispatcher probe, `bun test` or full suite was run. The stage index below is unchanged.

## Verdict

- **Overall: Partially functional.**
- **Technical support: Partial.** Registration, inspection, Night failure, field/pasture blocking, direct repair, the **live theft-deterrence consequence**, status and single-authority NAV are source-verified; storm damage, construct-work-order repair, flood protection and full observation remain incomplete.
- **Economics: Not verifiable** (source-only; no dispatcher probe).

Persona: seed `context.seed` (required by `inspect_infrastructure_asset`, supplied by `automation.ts`); ruleset `standard`; canonical opening with an agent-registered boundary fence (engine derives due 140, cost 100,000c); horizon 365 days. Claims **source-verified**; prior packs **historical/committed-artifact**; runtime **not re-probed**.

## Findings summary

7 open: FEN-01/FEN-02 (High), FEN-03/FEN-04/FEN-05/FEN-06 (Medium), FEN-07 (Low). Top: storm damage never reaches the asset; construct work orders cannot restore it; flood tool rejects its id.

**Now-fixed / confirmed-not-gaps:** scheduler now emits `infrastructureFieldGate` with failed asset ids and `repair_infrastructure_asset` (`scheduler/index.ts:826-862`); fallback schema no longer advertises ignored registration keys (`input-schema-fallbacks.ts:174`). The theft/service consequence is **live** (`farm-security.ts#theftExposureFactor`, `THEFT_UPLIFT_BY_ASSET.fence = 0.35`) — prior "no live service consumer" premise does not reproduce and is not recorded as a finding. Premise correction: live field-work consumer is `field-work-irrigation-gates.ts`.

## Stage index

1 [Identity/registration](stage-01-identity-registration-discovery.md) · 2 [Inspection/decay](stage-02-inspection-condition-decay.md) · 3 [Night failure/notices](stage-03-night-failure-notices.md) · 4 [Field blocking](stage-04-field-blocking-work-gating.md) · 5 [Build/repair](stage-05-build-repair-condition-restoration.md) · 6 [Enterprise service](stage-06-enterprise-service-interaction.md) · 7 [Storm/flood](stage-07-storm-flood-weather-damage.md) · 8 [Observation](stage-08-observation-alerts.md) · 9 [NAV/scoring](stage-09-nav-write-down-scoring.md) · 10 [Failure/recovery](stage-10-failure-modes-recovery.md) · 11 [Profit/invariants](stage-11-profit-invariants-repeatability.md) · [Findings](findings-and-fixes.md) · [Verification](verification.md)
