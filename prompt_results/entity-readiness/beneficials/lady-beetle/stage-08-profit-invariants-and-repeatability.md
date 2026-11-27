# Stage 08: Profit, invariants and repeatability

Entity: `lady_beetle` (Lady beetle). Reconcile a fixed-seed year through the 1,800c/acre release against yield/grade saved; report technical support and economics separately.

Overall verdict: **Partially functional** (technical support partial; economics not verifiable). Runtime probes: **none executed**; all claims below are source-verified.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Cost basis | source-verified | `releaseBeneficials` line 157 | `acres * 1800` cents, debited once |
| Benefit path | source-verified | `agronomy.ts:1166` fieldPestQuality | Quality factor changes graded harvest value |
| Invariants | source-verified | `assertStateInvariants`, field-state validation | PASS structurally |
| Fixed-seed 365-day reconciliation | not probed | none — no dispatcher probe | NOT VERIFIABLE from source alone |
| Second-season persistence | source-verified | active-only cap + persisted `field.beneficials` | Structurally supported; not runtime-probed |

## Complete trace

- **Public tool/action/schema:** `release_beneficials`, domain `field_work`, phase `M/A/E`, registered once in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` at order 24.6. The entry has no `inputSchema`, so `registry.ts#exportToolSchemas` publishes an empty closed object (B-F01).
- **Reachability:** `availableToolsForState` applies phase/domain predicates; the field id and beneficial id are validated in the handler, not by a caller-forged price.
- **Handler & mutation:** `beneficials.ts#releaseBeneficials` gates crop compatibility, active cap, inventory and cash, then posts `crop_protection`/`cash` once and appends a dated release to `field.beneficials`, consuming one matching `beneficial:lady_beetle` lot.
- **Settlement chain:** `agronomy.ts#fieldPestSuppression` → `cropRelevantBeneficialSuppression` → `beneficialSuppression` → `fieldPestQuality` (`agronomy.ts:1166`).
- **Observation:** `activeBeneficialReleaseView` via `observe-alerts.ts:2073` and the `beneficialReleases` field in `observe.ts#buildObservation`.
- **Invariants:** `assertStateInvariants` / field-state validation; no runtime re-check performed.

## Conclusion

Technical support is partial. Economic viability is **not verifiable**: no runtime probe, and the release price is per acre, so the prompt's flat-1,800c premise cannot be used for reconciliation.
