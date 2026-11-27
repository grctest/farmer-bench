# Stage 05: Expiry and repeatability

Entity: `lady_beetle` (Lady beetle). Verify the 30-day window expires deterministically and suppression is floored by `Math.max(MIN_SUPPRESSION, 1-efficacy)`.

Overall verdict: **Partially functional** (technical support partial; economics not verifiable). Runtime probes: **none executed**; all claims below are source-verified.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Active window | source-verified | `beneficials.ts#isActiveBeneficialRelease` | PASS — same year and `releasedDay <= day <= untilDay` |
| Expiry clamps at year end | source-verified | `untilDay = min(365, day+30)` | PASS |
| Floor not cap | source-verified | `beneficialSuppression` line 367 | PASS — efficacy 0.35 → 0.65 > 0.4 floor |
| Cap counts active only | source-verified | `releaseBeneficials` lines 137-143 | PASS — prior-year records cannot block season 2 |
| Persistence across tick/year | source-verified | `field.beneficials` on persisted field state; `runTick` | PASS structurally; not runtime-probed |

## Complete trace

- **Public tool/action/schema:** `release_beneficials`, domain `field_work`, phase `M/A/E`, registered once in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` at order 24.6. The entry has no `inputSchema`, so `registry.ts#exportToolSchemas` publishes an empty closed object (B-F01).
- **Reachability:** `availableToolsForState` applies phase/domain predicates; the field id and beneficial id are validated in the handler, not by a caller-forged price.
- **Handler & mutation:** `beneficials.ts#releaseBeneficials` gates crop compatibility, active cap, inventory and cash, then posts `crop_protection`/`cash` once and appends a dated release to `field.beneficials`, consuming one matching `beneficial:lady_beetle` lot.
- **Settlement chain:** `agronomy.ts#fieldPestSuppression` → `cropRelevantBeneficialSuppression` → `beneficialSuppression` → `fieldPestQuality` (`agronomy.ts:1166`).
- **Observation:** `activeBeneficialReleaseView` via `observe-alerts.ts:2073` and the `beneficialReleases` field in `observe.ts#buildObservation`.
- **Invariants:** `assertStateInvariants` / field-state validation; no runtime re-check performed.

## Conclusion

Expiry math is deterministic and season-repeatable in source.
