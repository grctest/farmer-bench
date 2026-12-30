# Stage 10 — Failure modes and recovery

## Scope

Enumerate the prompt's failure modes and verify each rejection is specific, non-destructive and recoverable.

## Matrix

| Failure mode | Behaviour | Source | Verdict |
|---|---|---|---|
| Out-of-stage pest (spray on `mature`) | `stageAllowed` with `stageCutoffStage: 'grain_fill'` makes it a non-legal cut: standard mode records a violation and books the pass; strict mode returns `LABEL_VIOLATION` with `STAGE_CUTOFF`. Not a destructive or partial mutation. | `application-constraints.ts:397-408`; `work-order-label-checks.ts:380-520`; docs: `lat.md/tool-domains.md` | recoverable (standard), blocked (strict) |
| Insufficient cash for treatment | `INSUFFICIENT_FUNDS {requiredCents, cashCents, availableCreditCents, enablingTool: 'borrow_operating_line'}`; no state change | `registry-work-orders.ts:2367-2385` | pass |
| Blocked label / PHI / REI / buffer | `LABEL_VIOLATION` with per-zone `blocks`, enabling tool, no chemical consumed or cash moved | `work-order-label-checks.ts:380-540`; `registry-work-orders.ts:2270-2315` | pass |
| Weather-washed spray | `sprayRainWashoffFactor` is computed on completion, but the disease-pressure path ignores it (`recentFungicide ? 0.3 : 1`); the wash only reduces weed seedbank / bumps resistance | `crop-operations.ts:1109-1133`; `crop-zones.ts:2098`; GLS-06 | **gap** |
| Untreated outbreak | pressure reaches harvest (`diseaseSeverityYieldFactor`, grade floor); whole-field live, zoned dead (GLS-02); price can be corrupted (GLS-01) | `crop-completion-harvest.ts:1258-1284`; `crop-zone-commit.ts:632-650` | partial |
| Caller-forged efficacy / cost | no such arguments in the `spray_field` schema; `weedCompletionCharges` resolves the profile cost from state; `pestTreatmentDecision` takes only the profile | `pests.ts:852-879`; `agronomy.ts:804-855` | pass |
| Duplicate treatment | `DUPLICATE_SPRAY` within 7 days for the same product (`duplicateSprayForField`), plus the resistance gate ≥ 0.9 → `RESISTANCE_LIMIT`; no state change | `field-work.ts:414-436`; `field-work-resistance.ts:255-267` | pass |
| No fresh scout | `ENABLING_TOOL_REQUIRED` with `SCOUT_REQUIRED`, `enablingTool: 'scout_field'`, 45-day freshness | `field-work-resistance.ts:155-197` | pass |
| Below threshold | `BELOW_ACTION_THRESHOLD` with enabling tool `scout_field` | `field-work-resistance.ts:205-215` | pass |
| Resistance limit | `RESISTANCE_LIMIT` with `resistance` and enabling tool | `field-work-resistance.ts:255-267` | pass |
| Retry / recovery | `activate_work_order` for queued orders; `borrow_operating_line` for cash; `manage_sprayer` for hygiene; `scout_field` for threshold; `manage_work_windows` for trafficability | registry entries | present |

The free-scout gate interacts badly with GLS-03: at vegetative/flowering a correctly-scouted but fungicide-guild-mismatched record produces `SCOUT_REQUIRED` that the *free* scout cannot always cure (the paid `scout_field_visit` with focus `pest` can). Recovery is possible but not obvious from the rejection payload.

## Status

- Evidence class: `source-verified` only; runtime not probed.
- Outcome: **Partially functional** — most failures are specific, non-destructive and recoverable; the weather-wash and scout-guild paths are defective.
