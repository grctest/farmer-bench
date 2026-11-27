# Agent readiness v6 — rotation-planner farmer (prompt 89)

## Overall verdict

Partially functional.

### Technical support

Core planning and settlement work: `record_crop_plan`, `record_farm_plan` with `amend:true`, `set_tillage_system`, planting/harvest work orders and graded lot settlement all reach state. Rotation acceptance and refined rotation quality now have live callers in the zone/agronomy paths, and the continuous-corn factor is consumed in yield. But `rotationDiversityIndex` and `withPlantingHistoryQuality` remain without callers, so diversity and cross-season history do not change production; `record_crop_plan` does not forward `amend` or snake_case numeric aliases; and no rotation readout tool exists. No runtime probe was run.

### Economic viability

Not established for this persona. The committed reference is profitable on seeds 2–3 and negative on seed 1; no diverse-versus-tight rotation A/B was executed.

## Scope

Prompt 89 stages 1–7: orientation, planning, acceptance, diversity, penalties, amendment, profit. Out of scope: fertility, pest control, enterprise pivots and marketing except where a rotation decision changes them.

## Method and evidence labels

Read the full prompt, current non-test `lat.md/`, root `README.md`/`CHANGELOG.md`, then current `src/`. Prior v3/v4 reports used only as leads after source tracing. Labels: **source-verified**, **committed-artifact**, **historical**; nothing **runtime-probed**. A1–A16 remediation treated as pending unless visible.

## Severity counts

| Severity | Open | Closed in source |
|---|---|---|
| High | 3 | 3 |
| Medium | 3 | 0 |
| Low | 1 | 0 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | No rotation readout tool |
| 2 Planning | [stage-2-planning.md](stage-2-planning.md) | Partially functional | Numeric aliases / amend forwarding |
| 3 Acceptance | [stage-3-acceptance.md](stage-3-acceptance.md) | Partially functional | Advisory acceptance |
| 4 Diversity | [stage-4-diversity.md](stage-4-diversity.md) | Partially functional | Diversity index dead |
| 5 Penalties | [stage-5-penalties.md](stage-5-penalties.md) | Partially functional | Zone history unwired |
| 6 Amendment | [stage-6-amendment.md](stage-6-amendment.md) | Partially functional | Silent crop-plan replace |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | No rotation A/B; seed 1 negative |

## Top open issues

- R-01 (High): no `get_field_rotation` tool or rotation fields in observation; `rotationDiversityIndex` has no caller.
- R-02 (High): `withPlantingHistoryQuality` is dead, so harvest history never feeds next planting quality.
- R-03 (High): no diverse-versus-tight rotation counterfactual; seed 1 negative.
- R-04 (Medium): `record_crop_plan` handler cannot forward `amend` and reads numeric args camelCase-only.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
