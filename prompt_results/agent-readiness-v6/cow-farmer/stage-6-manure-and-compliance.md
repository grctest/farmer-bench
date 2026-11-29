# Manure and compliance — cow farmer

**Verdict: Partially functional — unified readiness view now live (COW-03 resolved); NMP enforcement disabled (COW-04).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `get_mmp_status`, `apply_manure`, `manage_manure`, `manage_manure_storage` registries | distinct surfaces live | source-verified |
| Unified view | `observe.ts#manureReadinessObservation:2612`, published `:2875` | MMP/storage/applications merged (COW-03 resolved) | source-verified |
| Units | N/P/K engine-derived, setback/winter rejection | `manure-application.ts`, `state/manure-invariants.ts` | source-verified |
| Enforcement | `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT='disabled'` (`manure-management.ts:81`) | advisory (COW-04) | source-verified |
| Disclosure | `manureManagementStatus:213`, `syntheticNmpThresholdEnforcementStatus:355` | disabled state disclosed | source-verified |

## Trace

MMP, field application, storage and compost are now merged into one readiness observation with enabling tools — the prior split finding is resolved. Remaining gap: synthetic NMP enforcement is disabled and advisory (COW-04).

## How to fix

Add a critical compliance alert for the disabled enforcement state, or enable enforcement against catalog nutrient limits.
