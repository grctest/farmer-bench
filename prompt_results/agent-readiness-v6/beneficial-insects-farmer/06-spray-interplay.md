# 61.6 Spray interplay
| tool/schema | registration | handler | mutation | Night caller | state | observation | ledger/NAV | file:symbol | evidence | gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `spray_field` work-order completion | field_work | `applySprayWorkOrder` | removes active same-year releases; stamps REI | scheduler completion | `field.beneficials`, `field.rei` | spray result/label nodes | spray charges via agronomy weed/pest charges | `crop-operations.ts#applySprayWorkOrder:1038-1055`, `application-constraints.ts#checkApplicationLabel:521` | source-verified | Partial |

Verified: completing a spray filters surviving beneficials to releasedYear≠sprayYear OR untilDay<sprayDay (crop-operations.ts:1040-1044) — active releases expire on spray day as advertised, expired records retained (inactive). Label gate `checkApplicationLabel` has live callers (work-order-label-checks.ts:183, observe.ts:357) — rejection is pre-completion, non-destructive.
Avoided costs are real but indirect: no REI/drift/resistance/fuel is *credited* on release; avoidance = not booking spray work order (no spray charge, no REI stamp, no resistance bump in applySprayWorkOrder). fieldPestQuality also applies beneficial factor after spray (agronomy.ts:993) so spray+release stack on residual — narrative "instead of spraying" not enforced as mutual exclusion.
Dead helper: `crop-interventions.ts#reiEntryOutcome:435` has **no production caller** in src/ (grep: definition only) — REI entry outcome is instead enforced in activation (registry-work-order-activation.ts rei gate) using `reiEntryBlocked`/`reiOverrideConsequence` directly. Helper drift (Low, N61-5).
Greenhouse: spray does NOT reset `greenhouseClimate.beneficialReleases` counter — asymmetry with field seam (part of L-61-2).
Verdict: **Partial**.
