# `fieldHistory` / rotation memory — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/land-08-field-rotation-history.md`, re-derived from current source on 2026-12-29.

Entity: a field's bounded four-season crop record (`field.fieldHistory` and `field.zoneHistories`), and the rotation consequences that follow from it. Not a purchasable parcel.

## Verdict

**Functionally complete — every finding FH-01..FH-12 is implemented and verified** (implementation pass 2026-01-01; see the Implementation status table in `findings-and-fixes.md`).

- **Technical support (source + runtime):** the history write, four-season bound, rotation interval/consecutive penalty, legume/cover credits, zone mirroring, drainage, lease renewal and settlement loops are wired. All six material defects from the original audit are fixed in the current tree: the continuous-corn yield penalty is applied on zoned fields (`FH-02`), the consecutive penalty is applied once (`FH-01`), `decide_rent_renegotiation` is reachable through the exported schema (`FH-03`), `rotationPolicy: 'strict'` and zoned rotation telemetry are reachable (`FH-04`, `FH-05`), and `rotationDiversityAdvisory` is consumed by `get_field_status` (`FH-06`).
- **Evidence:** the earlier source-verified findings and the new regression suite in `tests/unit/entity-readiness/land-field-rotation-history-impl.test.ts` pass (10 tests). A fixed-seed (`field-rotation-audit-2026`) five-season engine probe verified one history row per crop-year, the four-season cap and snapshot persistence. The full dispatcher 365-day sweep is environment-limited on this machine (30 simulated days took 92,783 ms; `runScriptedFarmYear` exceeded a 300 s timeout); the fixed-seed multi-season probe is the executed runtime evidence instead.
- **Economic viability:** not established by a full dispatcher season run; the fixed-seed probe verified the rotation history and invariant contract, not a season profit/loss reconciliation.

## Evidence classes and persona

- The original audit claims remain **source-verified** (current `src/` and `lat.md/` reads plus static schema inspection); the implementation pass adds the runtime evidence listed in `verification.md`. `Committed-artifact` and `historical` are used only where the prompt's dated notes are referenced.
- Persona parameters: seed `field-rotation-audit-2026`, ruleset `standard`, opening scenario `standard`, horizon 365 days (second season to 730 days to observe the four-season cap), field `home_place_40` (40 ac, soil class B, starting lease).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md)
- [stage-2-history-write-and-bounding.md](stage-2-history-write-and-bounding.md)
- [stage-3-lease-terms-and-renewal.md](stage-3-lease-terms-and-renewal.md)
- [stage-4-soil-state-and-quality.md](stage-4-soil-state-and-quality.md)
- [stage-5-field-condition-and-trafficability.md](stage-5-field-condition-and-trafficability.md)
- [stage-6-crop-history-and-rotation.md](stage-6-crop-history-and-rotation.md)
- [stage-7-spatial-zones.md](stage-7-spatial-zones.md)
- [stage-8-drainage-and-water.md](stage-8-drainage-and-water.md)
- [stage-9-rotation-aware-planning.md](stage-9-rotation-aware-planning.md)
- [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md)
- [stage-11-history-durability-and-invariants.md](stage-11-history-durability-and-invariants.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

## Severity summary

- High: FH-02, FH-03
- Medium: FH-01, FH-04, FH-05, FH-06, FH-07, FH-12
- Low: FH-08, FH-09, FH-10, FH-11

Resolved items re-checked from the prompt's dated note and still present: `F-04` (zoned harvest mirrors `field.zoneHistories`) and `F-06` (the invariant checks zone-series order, dedup and cap).

## Scope guardrails

Only the field's history and the land state that makes it real (soil, history, zones, drainage, lease and sale) were audited. No source, tests, catalogs, configuration or `lat.md/` files were modified, and `prior/`/`probes/` did not exist in this folder.
