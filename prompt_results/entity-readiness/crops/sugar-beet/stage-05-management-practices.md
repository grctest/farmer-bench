# Stage 05 — Management practices: best and worst

**Verdict: Partially functional** — the crop-scoped lifter gate and field interventions are live, but the mandatory lifter cannot be acquired off-season (F-07).

## Evidence matrix

| Gate | Verification | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `beet_defoliator_lifter` exists in the equipment catalog (`kind: specialist`, `capabilities: ["harvest"]`, `crop_scope: ["sugar_beet"]`, 200 hp required, 8.5M¢ new) | `catalog/data/equipment.json:891-916` | source-verified |
| Reachable | `harvest_field` with a bound generic combine is refused at order time (`IMPLEMENT_INCOMPATIBLE`); `activate_work_order` requires an owned scoped lifter or a bound header (`root-crop harvest requires an owned scoped lifter`); `machineCapabilityVerdict` enforces the same rule for auto-dispatch | `tools/registry-work-order-harvest.ts:365-395`, `tools/registry-work-order-activation.ts:1400-1640`, `engine/scheduler/machine-capability.ts:1040-1070` | source-verified |
| Executed | Harvest settlement applies a 6% tare/breakage penalty only when no `beet`/`lifter` machine is bound (legacy unpriced fallback), recording `lifterBreakagePct` on the harvest report | `engine/crop-completion-harvest.ts:1347-1355` | source-verified |
| Effective | Planting seedbed/depth/down-force population factors, sprayer efficacy/hygiene/label/PHI/REI and irrigation gates all mutate persisted state; a blocked work order is refused before payment (seed/fertilizer not consumed) | `engine/crop-interventions.ts`, `tools/registry/field-work.ts`, `engine/crop-operations.ts` | source-verified |
| Effective | `plant_field` after a root crop is a hard `PLOW_REQUIRED` prerequisite (till must complete first); `plowRequiredNext` also prices a 0.85 yield penalty | `tools/registry-work-order-planting.ts:1524-1540`, `engine/crop-completion.ts:1022` | source-verified |
| Observable | `get_field_status` publishes `stoneLoad`, `soilTempC`, `cold_seedbed` warnings, `plowRequiredAlert`, and workload/PHI alerts with enabling tools | `tools/registry/observability.ts:901`, `engine/observe-alerts.ts` | source-verified |
| Repeatable | The scoped lifter persists on the machine fleet; a second sugar-beet season can reuse it; the plow obligation carries over via field history | `engine/field-history.ts:823`, `engine/scheduler/carry-over.ts:721` | source-verified |

## Trace notes

- The "mandatory plow the next season" is real (hard order gate + history marker).
- Off-season acquisition: `buy_machine` / `lease_machine` call `liftingWindowRefusal`, which compares `today + leadTimeDays` to the harvest window end of the *current* year. After ~Oct 4, a `beet_defoliator_lifter` (42-day lead) is refused with `OUTSIDE_LIFTING_WINDOW` and cannot be purchased for the following season until the window opens again (F-07).
- The 6% `lifterBreakagePct` fallback in settlement is effectively dead through the public surface because the activation gate already refuses a non-lifter binding for root crops.

## Relevant findings

- F-07 (Medium): off-season `beet_defoliator_lifter` purchase/lease refused by the same-year lifting-window gate.
