# Stage 01: Identity and profile

Entity: `lady_beetle` (Lady beetle). Verify `BENEFICIAL_PROFILES` loads `lady_beetle`, the cap is 6, the floor is 0.4, and scouting exposes the profile from state.

Overall verdict: **Partially functional** (technical support partial; economics not verifiable). Runtime probes: **none executed**; all claims below are source-verified.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Profile row exists | source-verified | `beneficials.ts#BENEFICIAL_PROFILES` | PASS — id, name, target `soybean_aphid`, efficacy 0.35, 1,800c/acre, 30 days |
| Cap = 6 | source-verified | `beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD` | PASS |
| Suppression floor = 0.4 | source-verified | `beneficials.ts` line 66 `MIN_SUPPRESSION` | PASS for value; LOW finding B-F03 — not exported |
| Price unit | source-verified | `costCentsPerAcre` in profile | CORRECTION — 1,800c per acre, not a flat 1,800c (B-F02) |
| Profile exposed to scouting | source-verified | `observe.ts#buildObservation` line 275, `BENEFICIAL_PROFILES` | PASS — catalogue published from same authority |

## Complete trace

- **Public tool/action/schema:** `release_beneficials`, domain `field_work`, phase `M/A/E`, registered once in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` at order 24.6. The entry has no `inputSchema`, so `registry.ts#exportToolSchemas` publishes an empty closed object (B-F01).
- **Reachability:** `availableToolsForState` applies phase/domain predicates; the field id and beneficial id are validated in the handler, not by a caller-forged price.
- **Handler & mutation:** `beneficials.ts#releaseBeneficials` gates crop compatibility, active cap, inventory and cash, then posts `crop_protection`/`cash` once and appends a dated release to `field.beneficials`, consuming one matching `beneficial:lady_beetle` lot.
- **Settlement chain:** `agronomy.ts#fieldPestSuppression` → `cropRelevantBeneficialSuppression` → `beneficialSuppression` → `fieldPestQuality` (`agronomy.ts:1166`).
- **Observation:** `activeBeneficialReleaseView` via `observe-alerts.ts:2073` and the `beneficialReleases` field in `observe.ts#buildObservation`.
- **Invariants:** `assertStateInvariants` / field-state validation; no runtime re-check performed.

## Conclusion

Identity and bounds are source-present; the two drifts are the per-acre price reading and the non-exported floor.
