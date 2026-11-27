# Stage 02: Release action and cost

Entity: `lady_beetle` (Lady beetle). Verify the tool charges from persisted input lot, writes a dated 30-day release, enforces the cap, and posts nothing on rejection.

Overall verdict: **Partially functional** (technical support partial; economics not verifiable). Runtime probes: **none executed**; all claims below are source-verified.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Public tool registered once | source-verified | `field-work.ts#fieldWorkToolEntries` order 24.6 | PASS — name/action `release_beneficials` |
| Exported schema admits args | source-verified | `field-work.ts` (no `inputSchema`), `registry.ts#exportToolSchemas` | FAIL — B-F01; `fieldId`/`beneficialId`/`lotId` hidden |
| Cost from profile + state acres | source-verified | `beneficials.ts#releaseBeneficials` lines 157-160 | PASS — `max(1, round(acres * 1800))` |
| Dated release with window | source-verified | `releaseBeneficials` lines 167-173 | PASS — `releasedYearIndex`, `releasedDay`, `untilDay = min(365, day+30)` |
| Input lot consumed | source-verified | `beneficials.ts#consumeBeneficialLot` | PASS — matching `beneficial:lady_beetle` lot decremented by one; B-F04 for explicit `lotId` |
| Six-release cap | source-verified | `releaseBeneficials` lines 137-143 | PASS — active-only count, `RECORD_CAP_EXCEEDED` before ledger |
| Rejection posts nothing | source-verified | all early returns precede `postLedgerEntry` | PASS |

## Complete trace

- **Public tool/action/schema:** `release_beneficials`, domain `field_work`, phase `M/A/E`, registered once in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` at order 24.6. The entry has no `inputSchema`, so `registry.ts#exportToolSchemas` publishes an empty closed object (B-F01).
- **Reachability:** `availableToolsForState` applies phase/domain predicates; the field id and beneficial id are validated in the handler, not by a caller-forged price.
- **Handler & mutation:** `beneficials.ts#releaseBeneficials` gates crop compatibility, active cap, inventory and cash, then posts `crop_protection`/`cash` once and appends a dated release to `field.beneficials`, consuming one matching `beneficial:lady_beetle` lot.
- **Settlement chain:** `agronomy.ts#fieldPestSuppression` → `cropRelevantBeneficialSuppression` → `beneficialSuppression` → `fieldPestQuality` (`agronomy.ts:1166`).
- **Observation:** `activeBeneficialReleaseView` via `observe-alerts.ts:2073` and the `beneficialReleases` field in `observe.ts#buildObservation`.
- **Invariants:** `assertStateInvariants` / field-state validation; no runtime re-check performed.

## Conclusion

The release is a real paid state mutation; exposure is the only core gate failure.
