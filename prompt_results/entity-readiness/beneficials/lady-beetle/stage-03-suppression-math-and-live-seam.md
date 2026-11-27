# Stage 03: Suppression math and the live seam

Entity: `lady_beetle` (Lady beetle). Verify `beneficialSuppression` is reached by the settlement chain to `fieldPestQuality`, and resolve the stale `beneficialFieldFactor` claim.

Overall verdict: **Partially functional** (technical support partial; economics not verifiable). Runtime probes: **none executed**; all claims below are source-verified.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| `beneficialSuppression` defined | source-verified | `beneficials.ts` lines 345-368 | PASS — strongest matching efficacy, `Math.max(0.4, 1-efficacy)` |
| Live settlement chain | source-verified | `agronomy.ts:26-28`, `#fieldPestSuppression` (441), `#fieldPestQuality` (1141-1170) | PASS — `fieldPestSuppression` → `cropRelevantBeneficialSuppression` → `beneficialSuppression` passes as beneficialFactor at line 1166 |
| `beneficialFieldFactor` role | source-verified | `beneficials.ts#beneficialFieldFactor`; `field-work.ts:424`; `observe-alerts.ts:2073` | CORRECTION — it feeds a tool-side `fieldPestQuality` preview and the release result view, NOT the harvest settlement chain (B-F05) |
| Stale duplicate source file | source-verified | `agronomy.ts.new` | PRESENT — uncompiled `.new` file repeats an older import of `beneficialSuppression`; not a live caller |
| No-release baseline | source-verified | `beneficialSuppression` returns 1 when no active release | PASS — standard runs unchanged |

## Complete trace

- **Public tool/action/schema:** `release_beneficials`, domain `field_work`, phase `M/A/E`, registered once in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` at order 24.6. The entry has no `inputSchema`, so `registry.ts#exportToolSchemas` publishes an empty closed object (B-F01).
- **Reachability:** `availableToolsForState` applies phase/domain predicates; the field id and beneficial id are validated in the handler, not by a caller-forged price.
- **Handler & mutation:** `beneficials.ts#releaseBeneficials` gates crop compatibility, active cap, inventory and cash, then posts `crop_protection`/`cash` once and appends a dated release to `field.beneficials`, consuming one matching `beneficial:lady_beetle` lot.
- **Settlement chain:** `agronomy.ts#fieldPestSuppression` → `cropRelevantBeneficialSuppression` → `beneficialSuppression` → `fieldPestQuality` (`agronomy.ts:1166`).
- **Observation:** `activeBeneficialReleaseView` via `observe-alerts.ts:2073` and the `beneficialReleases` field in `observe.ts#buildObservation`.
- **Invariants:** `assertStateInvariants` / field-state validation; no runtime re-check performed.

## Conclusion

The live seam is real and reaches settlement through `cropRelevantBeneficialSuppression`, not through `beneficialFieldFactor`; the prompt's asserted chain is not source-verified.
