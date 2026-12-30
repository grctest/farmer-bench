# `fieldHistory` / rotation memory — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/land-08-field-rotation-history.md`, re-derived from current source on 2026-12-29.

Entity: a field's bounded four-season crop record (`field.fieldHistory` and `field.zoneHistories`), and the rotation consequences that follow from it. Not a purchasable parcel.

## Verdict

**Partially functional** — source-verified; runtime not re-probed (no operator authorization for a dispatcher probe).

- **Technical support (source):** the history write, four-season bound, rotation interval/consecutive penalty, legume/cover credits, zone mirroring, drainage, lease renewal and settlement loops are all wired. Six material defects block a clean end-to-end rotation loop: the continuous-corn yield penalty is skipped on every zoned (default realism) field (`FH-02`), the consecutive penalty is applied twice on zoned fields (`FH-01`), the rent-renegotiation decision tool is unreachable through the exported schema (`FH-03`), the `rotationPolicy: 'strict'` gate and the zoned rotation warning are unreachable/absent (`FH-04`, `FH-05`), and the diversity index has no production consumer (`FH-06`).
- **Economic viability:** **not established**. No fixed-seed 365-day or second-season dispatcher run was executed. Source arithmetic shows the rotation penalties and legume credits reach yield/quality (within the defects above) but does not establish a season's profitability.

## Evidence classes and persona

- Every material claim in the stage reports is **source-verified** (current `src/` and `lat.md/` reads plus static schema inspection). No `runtime-probed` claims were made. `Committed-artifact` and `historical` are used only where the prompt's dated notes are referenced.
- Persona parameters chosen and recorded (not executed): seed `field-rotation-audit-2026`, ruleset `standard`, opening scenario `standard`, horizon 365 days (second season to 730 days to observe the four-season cap), field `home_place_40` (40 ac, soil class B, starting lease).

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
