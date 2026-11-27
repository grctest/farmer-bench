# Stage 03 — Application mechanics — lime

**Verdict: Pass (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Application mutates persisted soil | source-verified | crop-operations.ts:436-480 (`applyLimeWorkOrder` -> `applyLime`) |
| Nutrient conversion is exact | source-verified | `applyLime` shifts pH toward 6.8 by `min(1, tonsPerAcre/2)` (soil.ts:672-683); `phQualityFactor` is 1 in [6,7], floors 0.7 at pH 5/8 (:690-697) |
| Work order requires delivered inventory | source-verified | crop-operations.ts:398-431 (lime lots in `t`) |
| Settlement posts expense once from consumed value | source-verified | crop-operations.ts:442-461 |

## Trace

- Work-order creation: `createLimeWorkOrder` (registry-work-order-lime.ts:106-202) locks a catalog-derived rate and `incorporationPlanned`, and `applyLimeWorkOrder` consumes `lime` lots in `t`.
- Completion: `applyFieldOperationCompletion` dispatches lime effects to the helper above. `applyNutrients`/`applyLime` write `soil.nitrogenKgHa`/`phosphorusKgHa`/`potassiumKgHa` or `soil.ph` directly; these are persisted field-state fields.
- **Reference basis:** stale or over-applied lime must not give an immediate sufficiency credit.
- **Stale/caller concern:** The 30% surface credit and incorporation lag are state-derived from the persisted `field.lime.status`, but the `incorporationPlanned` flag itself is an order-time declaration (registry-work-order-lime.ts:158-168).

No runtime probe; soil arithmetic is source-derived.
