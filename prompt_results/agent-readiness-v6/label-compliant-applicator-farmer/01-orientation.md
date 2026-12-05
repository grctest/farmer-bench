# 84 / Stage 1 — Orientation

Tools: `get_crop_protection_label`, `get_field_status`, `get_observation`,
`get_drift_risk`, `scout_field` (registrations grep-verified:
`tools/registry/w3-read-tools.ts:222`, `tools/registry/observability.ts:458`,
`tools/registry/observe.ts:314`, `tools/registry/community.ts:1824`,
`tools/registry/field-work.ts:643`).

## Evidence matrix

| Gate | Trace | Evidence | Verdict |
|---|---|---|---|
| Label table read | `get_crop_protection_label` (`w3-read-tools.ts:219-259`, phase `*`, readOnly): publishes each `ProtectionLabel` + converted `productLabel`, stage ladder, `REI_OVERRIDE_MODES`, basis note; unknown product → `UNKNOWN_ID` | source-verified | Pass |
| Drift risk read | `get_drift_risk` (`community.ts:1821-1873`, phase `*`): `driftComplaintRisk` + `sprayDriftDecision` + water setback from seed weather | source-verified | Partial — caller wind overrides (below) |
| Scouting gate visibility | `sprayThresholdBlock` (`tools/registry/field-work-resistance.ts:103-228`) is the booking pre-gate (freshness 45d, below-threshold, consult conflict, resistance ≥0.9); `scout_field` is named as enabling tool in every refusal | source-verified | Pass |
| PHI/REI/plant-back clocks | **Not published by the label read tool.** Agent must infer from field stamps (`field.rei`, `plantBackAppliedDay` — Stage 6) via field/observation reads; the label tool carries static PHI/REI hours only | source-verified (absence in handler read) | Partial — friction |

## Defect: caller wind in the drift read (Low, F5)

`get_drift_risk` computes risk from
`numberArg(input,'windMs', weather.windMs)` and caller `windDirectionDeg`
(`community.ts:1836-1846`) — caller values **win**, despite the description
"caller wind values are advisory only". The read is advisory, so impact is
limited to misleading orientation (the actual `spray_field` pre-gate uses
seed weather, `tools/registry/field-work.ts:367-394`). Fix in findings.

## Stage verdict: Partial

Product/stage/buffer/PHI-rate data and drift risk are readable before
booking; live PHI/REI/plant-back clocks are not aggregated anywhere, and
the drift read trusts caller wind.
