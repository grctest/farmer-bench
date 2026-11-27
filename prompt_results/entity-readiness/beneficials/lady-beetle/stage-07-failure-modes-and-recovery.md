# Stage 07: Failure modes and recovery

Entity: `lady_beetle` (Lady beetle). Enumerate six-release cap, insufficient cash/inventory, incompatible target, expired record and duplicate release.

Overall verdict: **Partially functional** (technical support partial; economics not verifiable). Runtime probes: **none executed**; all claims below are source-verified.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Cap | source-verified | `releaseBeneficials` line 141 | `RECORD_CAP_EXCEEDED`, no mutation |
| Insufficient funds/inventory | source-verified | `releaseBeneficials` lines 151-163 | Specific codes, all before ledger |
| Invalid target | source-verified | `beneficialTargetsCrop` | `INCOMPATIBLE_BENEFICIAL` before any charge |
| Expired release | source-verified | `isActiveBeneficialRelease` | Excluded from suppression and cap |
| Duplicate release | source-verified | `uniqueBeneficialReleaseId(taken)` | Unique id across all fields; a repeat call is a second paid release, not an error |
| No failed release mints cash/lot | source-verified | early returns precede `postLedgerEntry` and field write | PASS |

## Complete trace

- **Public tool/action/schema:** `release_beneficials`, domain `field_work`, phase `M/A/E`, registered once in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` at order 24.6. The entry has no `inputSchema`, so `registry.ts#exportToolSchemas` publishes an empty closed object (B-F01).
- **Reachability:** `availableToolsForState` applies phase/domain predicates; the field id and beneficial id are validated in the handler, not by a caller-forged price.
- **Handler & mutation:** `beneficials.ts#releaseBeneficials` gates crop compatibility, active cap, inventory and cash, then posts `crop_protection`/`cash` once and appends a dated release to `field.beneficials`, consuming one matching `beneficial:lady_beetle` lot.
- **Settlement chain:** `agronomy.ts#fieldPestSuppression` → `cropRelevantBeneficialSuppression` → `beneficialSuppression` → `fieldPestQuality` (`agronomy.ts:1166`).
- **Observation:** `activeBeneficialReleaseView` via `observe-alerts.ts:2073` and the `beneficialReleases` field in `observe.ts#buildObservation`.
- **Invariants:** `assertStateInvariants` / field-state validation; no runtime re-check performed.

## Conclusion

Rejections are specific and non-destructive; duplicate release is a deliberate second purchase, disclosed here.
