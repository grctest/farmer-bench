# Stage 04: Pest interaction

Entity: `lady_beetle` (Lady beetle). Verify a live release against `soybean_aphid` reduces pressure and improves harvested quality, with a second field as control.

Overall verdict: **Partially functional** (technical support partial; economics not verifiable). Runtime probes: **none executed**; all claims below are source-verified.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Target pest published | source-verified | `pests.ts:113` `soybean_aphid` profile, `beneficials.ts#beneficialTargetsCrop` | PASS — crop gate uses published pest guilds |
| Suppression applied to quality | source-verified | `agronomy.ts#fieldPestQuality` line 588 `withBeneficials` | PASS — `1 - (1-quality)*factor` |
| Control field | source-verified | `beneficialSuppression` returns 1 with no release | PASS structurally (no runtime probe) |
| Harvest settlement consumes it | source-verified | `agronomy.ts:1166` | PASS |

## Complete trace

- **Public tool/action/schema:** `release_beneficials`, domain `field_work`, phase `M/A/E`, registered once in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` at order 24.6. The entry has no `inputSchema`, so `registry.ts#exportToolSchemas` publishes an empty closed object (B-F01).
- **Reachability:** `availableToolsForState` applies phase/domain predicates; the field id and beneficial id are validated in the handler, not by a caller-forged price.
- **Handler & mutation:** `beneficials.ts#releaseBeneficials` gates crop compatibility, active cap, inventory and cash, then posts `crop_protection`/`cash` once and appends a dated release to `field.beneficials`, consuming one matching `beneficial:lady_beetle` lot.
- **Settlement chain:** `agronomy.ts#fieldPestSuppression` → `cropRelevantBeneficialSuppression` → `beneficialSuppression` → `fieldPestQuality` (`agronomy.ts:1166`).
- **Observation:** `activeBeneficialReleaseView` via `observe-alerts.ts:2073` and the `beneficialReleases` field in `observe.ts#buildObservation`.
- **Invariants:** `assertStateInvariants` / field-state validation; no runtime re-check performed.

## Conclusion

Pest interaction is source-verified to the settlement path; no paired-field runtime probe was executed.
