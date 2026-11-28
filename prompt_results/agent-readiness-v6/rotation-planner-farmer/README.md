# Agent readiness v6 — the rotation-planner farmer (prompt 89)

## Overall verdict

Partially functional.

### Technical support

Source-verified: crop plans and farm plans, four-season field history, acceptance/diversity readouts, tight-rotation quality/yield penalties and zone handling are live. Four gaps remain: `rotationAcceptance` is advisory with no planting gate, the live harvest path drops the continuous-corn ceiling context, diversity is a proxy readout, and per-field plan amendment is not forwarded. Several formerly-dead zone-history helpers now have live callers (R-05 partially resolved). No runtime probe was run.

### Economic viability

Not established for this persona. The committed reference (`docs/reference/scripted-year-baseline.json`, README) reports seeds 1–3 unprofitable; no diverse-versus-tight persona A/B exists.

## Scope

Prompt 89 stages 1–7; scope limited to rotation sequence and its persisted quality/yield effects. Fertility, pest control and marketing are out of scope except where a rotation decision changes them.

## Method and evidence labels

Source-first audit of the current tree. Prior agent-readiness, code-quality, sales and environmental audits were treated as leads only. Labels: **source-verified**, **committed-artifact**, **historical**. Nothing is labelled **runtime-probed**.

## Severity counts

| Severity | Open | Partially closed | Closed in source |
|---|---|---|---|
| Critical | 0 | 0 | 0 |
| High | 2 | 0 | 0 |
| Medium | 2 | 0 | 0 |
| Low | 0 | 1 | 0 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | R-01: acceptance is a readout, not a gate. |
| 2 planning | [stage-2-planning.md](stage-2-planning.md) | Partially functional | R-04: per-field amendment not forwarded. |
| 3 acceptance | [stage-3-acceptance.md](stage-3-acceptance.md) | Partially functional | R-01: no live planting path consumes acceptance as a refusal. |
| 4 diversity | [stage-4-diversity.md](stage-4-diversity.md) | Partially functional | R-03: diversity is a proxy readout. |
| 5 penalties | [stage-5-penalties.md](stage-5-penalties.md) | Partially functional | R-02: continuous-corn ceiling dropped at harvest. |
| 6 amendment | [stage-6-amendment.md](stage-6-amendment.md) | Partially functional | R-04: `record_crop_plan` does not forward `amend`. |
| 7 profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | No persona-pure fixed-seed A/B. |

## Top open issues

- R-01 (High): `rotationAcceptance` is advisory and never refuses a planting
- R-02 (High): the live harvest path drops the continuous-corn ceiling context
- R-03 (Medium): diversity is a readout with a scripted proxy consumer, not a settlement path
- R-04 (Medium): `record_crop_plan` does not forward `amend` or revision fields

## Now-fixed / resolved items

- **R-05 partially resolved in source:** `historyForFieldZone` (`field-history.ts:394,462`), `mergeFieldZoneHistoriesToField` (`:370,531`) and `rotationPenaltyForFieldZone` (`:485`) now have live callers through `zonedRotationPenaltyFactor`, which `agronomy.ts:1525` consumes. The stale "all zone-history helpers are pure/dead" claim is no longer accurate; `rotationPenaltyForZone` (`crop-zones.ts:1104`) and `plantingRotationQuality`/`withPlantingHistoryQuality` remain without external callers, so the finding is retained at reduced scope.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
