# Stage 5 — Targeted intervention

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `release_beneficials`, `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status` — one entry each (source-verified) |
| Reachable | Pass | Catalog beneficial/wildlife ids, cash, owner hours, real field (source-verified) |
| Executed | Pass | `releaseBeneficials` (`beneficials.ts:119`) stores bounded releases; `installWildlifeControl` (`wildlife.ts:570`) stores control records (source-verified) |
| Effective | Pass | `beneficialFieldFactor`/`beneficialSuppression` and `wildlifeFieldFactor` feed pest/damage factors (`agronomy.ts:1171`, `beneficials.ts:345`) (source-verified) |
| Observable/recoverable | Pass | `get_wildlife_status` and `beneficialAlerts` publish efficacy and `enablingTool:'release_beneficials'` (source-verified) |
| Settled/durable | Pass | Release/control records bounded by caps and expiry days (source-verified) |
| Repeatable/economical | Pass | `advancePestPressure` (`pests.ts:23`) is called by `agronomy.ts:513`; rejected treatments leave retry paths (source-verified) |

## Trace

`releaseBeneficials` is invoked from `field-work.ts:1225` and `greenhouse.ts:164`; `beneficialFieldFactor` (`beneficials.ts:268`) and `beneficialSuppression` (`:345`) feed `agronomy.ts` pest suppression, and `beneficialAlerts` (`:245`) publishes active releases with `enablingTool`. `wildlifeFieldFactor` (`wildlife.ts:430`) is consumed at `agronomy.ts:1171` for crop damage/quality. `checkApplicationLabel` (`engine/application-constraints.ts:343`) is re-exported by `tools/work-order-label-checks.ts` and applied at work-order creation; label/REI rejections return specific codes with no state mutation. Normal crop work orders bind a machine/operator or queue with `enablingTool`. No runtime probe was run.
