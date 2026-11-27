# Stage 06: Observation and alerts

Entity: `lady_beetle` (Lady beetle). Verify scouting discloses active releases, targets, days remaining and suppression plus the next enabling tool.

Overall verdict: **Partially functional** (technical support partial; economics not verifiable). Runtime probes: **none executed**; all claims below are source-verified.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Active release view | source-verified | `beneficials.ts#activeBeneficialReleaseView` | PASS — id, targets, daysRemaining, suppression, `enablingTool: release_beneficials` |
| Live caller | source-verified | `observe-alerts.ts:2073` | PASS |
| Observation field view | source-verified | `observe.ts` line 810 `beneficialReleases` | PASS |
| Catalog in observation | source-verified | `observe.ts:275` | PASS |

## Complete trace

- **Public tool/action/schema:** `release_beneficials`, domain `field_work`, phase `M/A/E`, registered once in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` at order 24.6. The entry has no `inputSchema`, so `registry.ts#exportToolSchemas` publishes an empty closed object (B-F01).
- **Reachability:** `availableToolsForState` applies phase/domain predicates; the field id and beneficial id are validated in the handler, not by a caller-forged price.
- **Handler & mutation:** `beneficials.ts#releaseBeneficials` gates crop compatibility, active cap, inventory and cash, then posts `crop_protection`/`cash` once and appends a dated release to `field.beneficials`, consuming one matching `beneficial:lady_beetle` lot.
- **Settlement chain:** `agronomy.ts#fieldPestSuppression` → `cropRelevantBeneficialSuppression` → `beneficialSuppression` → `fieldPestQuality` (`agronomy.ts:1166`).
- **Observation:** `activeBeneficialReleaseView` via `observe-alerts.ts:2073` and the `beneficialReleases` field in `observe.ts#buildObservation`.
- **Invariants:** `assertStateInvariants` / field-state validation; no runtime re-check performed.

## Conclusion

Observation is wired; the agent can see releases and the next tool, subject to the schema-exposure defect for the tool itself.
