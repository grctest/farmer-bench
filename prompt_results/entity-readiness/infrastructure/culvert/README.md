# Entity-readiness audit — `culvert` (infrastructure asset, due day 120)
## Renewal verdict (current source, 2026-11-30)

**Overall: Partially functional.** Core gap: CUL-OBS — CUL-OBS [Low] Infrastructure observation projection still omits an assets array; CUL-ECON — CUL-ECON [Low] No fixed-seed entity-level economics evidence

Renewed 2026-11-30 by direct `src/farmbench/` reads only; no runtime provider, dispatcher probe, `bun test` or full suite was run. The stage index below is unchanged.

## Verdict

- **Overall: Partially functional.**
- **Technical support: Partial.** Registration, seeded inspection, Night failure, field blocking, direct repair, status and one-authority NAV are live; storm damage, construct-work-order repair, flood protection and full observation are incomplete.
- **Economics: Not verifiable** (source-only; no dispatcher probe).

Persona: seed `context.seed` (required by `inspect_infrastructure_asset`, supplied by `automation.ts`); ruleset `standard`; canonical opening with an agent-registered culvert (engine derives due 120, cost 100,000c); horizon 365 days. Claims are **source-verified**; prior packs **historical/committed-artifact**; runtime **not re-probed**.

## Findings summary

8 open: CUL-01/CUL-02 (High), CUL-03/CUL-04/CUL-05/CUL-06/CUL-07 (Medium), CUL-08 (Low). Top: storm damage never reaches the asset; construct work orders cannot restore it; `protect_flood_assets` rejects its id.

**Now-fixed:** scheduler now emits `infrastructureFieldGate` details with `repair_infrastructure_asset` (`scheduler/index.ts:826-862`); fallback schema no longer advertises ignored registration keys (`input-schema-fallbacks.ts:174`). Premise correction: live field-work consumer is `field-work-irrigation-gates.ts`.

## Stage index

1 [Identity/registration](stage-01-identity-registration-discovery.md) · 2 [Inspection/decay](stage-02-inspection-condition-decay.md) · 3 [Night failure/notices](stage-03-night-failure-notices.md) · 4 [Field blocking](stage-04-field-blocking-work-gating.md) · 5 [Build/repair](stage-05-build-repair-condition-restoration.md) · 6 [Enterprise service](stage-06-enterprise-service-interaction.md) · 7 [Storm/flood](stage-07-storm-flood-weather-damage.md) · 8 [Observation](stage-08-observation-alerts.md) · 9 [NAV/scoring](stage-09-nav-write-down-scoring.md) · 10 [Failure/recovery](stage-10-failure-modes-recovery.md) · 11 [Profit/invariants](stage-11-profit-invariants-repeatability.md) · [Findings](findings-and-fixes.md) · [Verification](verification.md)
