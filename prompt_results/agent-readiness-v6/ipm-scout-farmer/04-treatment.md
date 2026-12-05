# Stage 4 — Treatment

Tools: `spray_field` (field-work.ts ~:360-442) → `createSprayWorkOrder` (registry-work-orders.ts:1708) → activation (`activate_work_order`, scheduler.ts:369 → registry-work-order-activation.ts#activateOperationWorkOrder:133) → completion `applySprayWorkOrder` (crop-operations.ts:1249, via crop-completion.ts:1646).

| Element | Evidence (source-verified) |
|---|---|
| Schema/registration | spray_field phase M/A/E (via field-work entries); fallback JSON keys + SPRAY_HANDLER_ARG_KEYS; rateLPerAcre aliases rateLPerAc/rate_l_ac/rate (registry-work-orders.ts:1739-1743) |
| Reachable gates (booking) | Drift proceed check (:370-394), sprayThresholdBlock (:395, freshness 45d, treatment.treat, resistance ≥0.9, consult hold — field-work-resistance.ts:103-228), LABEL_RATE_EXCEEDED (:401-417), DUPLICATE_SPRAY same product completed (:418-438), catalog product category crop_protection + unit L (:1726-1738), growth stage must match stand (:1755-1776), sprayer changeover unless uncleanOverride (:1777-1791), inventory rate*acres else QUEUED with missingL/enablingTool order_input (:1908-1930), expired lot id heuristic unless override (:1931-1944), setup bounds pressure/boom/water (:1868-1890), tank-mix ≤4 + conflict (:1891-1907) |
| Label gates | checkStandardSprayBlocks/checkZoneSprayBlocks refuse LABEL_VIOLATION at booking (:1958-2002); applySprayLabelChecks records non-legal warnings (:2005-2022). Certification enforced at activation not booking (:1945-1946 comment + activation operator qualification) |
| Execution | maybeActivateCropWorkOrder requireRunnable (:2057-2059); activation binds machine/operator, capability/fuel/cert gates (activation file). Queued/insufficient-inventory orders surface enablingTool order_input — actionable recovery |
| Completion mutation | applySprayWorkOrderCore (crop-operations.ts:791+): consumes inventory lots FIFO-ish by product/unit L (:841-870), posts crop_protection/inventory ledger (:874-910), efficacy via sprayCoverageEfficacy (crop-interventions.ts:215; base×setup×scouting×subLabel −drift), REI stamp unified 12h (:1035-1036; label conversion also 12h, application-constraints.ts:813), plant-back, herbicideCarryover += rate/max*0.25 (+0.1 underdose), sprayDamage over-rate, weedSeedbank escape on underdose/efficacy<0.85, beneficials killed same-year (:1040-1055), drift complaints/stop-breach priced |
| Night/scheduler caller | Scheduler completes order → crop-completion applySprayWorkOrder; agronomy Night then reads completed sprays via sprayControlRecently (crop-zones.ts:1658+) |
| Persisted/invariants | sprayApplications++, sprayRateByProduct, rei{}, plantBack stamps; order-id keyed ledger memo `Spray <product> (<order.id>)` |
| Observation | scout advice + field status resistance; activation rejections specific codes |
| Ledger/NAV | Inventory value → crop_protection expense once at completion; cash not debited at booking (inventory already paid at purchase) |
| file:symbol | registry-work-orders.ts#createSprayWorkOrder; work-order-label-checks.ts#applySprayLabelChecks/#checkStandardSprayBlocks; registry-work-order-activation.ts#activateOperationWorkOrder; crop-operations.ts#applySprayWorkOrder; crop-interventions.ts#sprayCoverageEfficacy |
| Evidence | source-verified |
| **Gate verdict** | **Partial→Pass on Exposed/Reachable/Executed/Settled; Effective partial** due Stage-3 divergent pressure feeding efficacy/advice. No source-verified double-charge: completion keyed by order effectData replay guard in scheduler (lat crop-operations.md) |
