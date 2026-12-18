# Stage 2 - Treatment discipline

Planned season: seed `1`, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days /
1,460 ticks. No run was executed.

## Stage verdict

**Partially functional.** `manage_livestock action=treat` is exposed and dispatched, records a
persisted treatment with an integer tick withdrawal, validates species, route, dose and duration,
extends withdrawal on an overdose, and scopes per-animal treatment through `animalIds`. Two gaps
break the discipline: the restricted-product vet-script gate trusts a caller-supplied string, and an
unlisted product accepts a caller-supplied zero withdrawal. Treatment ids are also not collision-free.

## Evidence matrix

| Gate | Surface | Registration and availability | Handler / engine mutation | Persisted state and invariants | Sale-gate consumption | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `manage_livestock action=treat` | order 81, domain `livestock`, phase `M/A/E`, `available` when `state.livestock.length > 0`, prerequisite `livestock` | `treatLivestock` via the husbandry action table | appends `herd.treatments[]`, `herd.treatmentPrecision[]` | - | - | no posting | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock` | source-verified | Pass |
| Exposed | treatment arguments | generated provider schema from `TOOL_ARG_KEYS_BY_NAME` + `COMMON_TOOL_ARG_KEYS` | handler reads `product`/`productId`, `doseMlPerHead`, `dose_mg_per_kg`, `route`, `durationDays`, `vetScriptId`/`vet_script_id`, `withdrawalTicks`, `animalIds`, `cohortId`, `weightKg` | - | - | - | - | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | source-verified | **Partial**: `doseMgPerKg` and `weightKg` are not advertised; `treat`'s description omits `vetScriptId`, `durationDays`, `animalIds` |
| Executed | product/species rules | `TREATMENT_PRODUCT_RULES` | `assessTreatmentPrecision` blocks a species mismatch with `PRODUCT_SPECIES_MISMATCH` | - | - | - | - | `src/farmbench/engine/livestock-husbandry.ts#assessTreatmentPrecision` | source-verified | Pass |
| Executed | dose / route / duration | `WEIGHT_DOSE_BAND_MG_PER_KG` | under-dose keeps the disease, overdose extends withdrawal 1.5x, route mismatch and short course are allowed but do not cure | `treatmentPrecision` bounded to 16 | - | - | - | `assessTreatmentPrecision` | source-verified | Pass |
| Executed | vet-script requirement | `RESTRICTED_PRODUCTS = ['controlled-sedative']` | only checks `vetScriptId.trim().length > 0` | - | - | - | - | `assessTreatmentPrecision` lines 1244-1256 | source-verified | **Fail** |
| Executed | per-head vs whole-herd scope | `parseAnimalScope` | `animalIds` capped at 100, unknown ids refused; individuals get `withdrawalUntilDay`/`withdrawalUntilYearIndex` | `individuals[]` | `saleGateForHerd` scopes grouped records by treated ids | herd detail | - | `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` | source-verified | Pass |
| Executed | minimum withdrawal | `TREATMENT_PRODUCT_RULES[].defaultWithdrawalTicks` | a requested withdrawal below the label is refused `WITHDRAWAL_TOO_SHORT`; settled withdrawal is `max(requested, precision)` | `withdrawalTicks` integer >= 0 | `withdrawalTicksRemaining` | countdown | - | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` | source-verified | Pass for listed products |
| Executed | unlisted product | rule `undefined` | `labelWithdrawalTicks = 0`; `precision.withdrawalTicks = requested ?? 48`; a caller `withdrawalTicks: 0` is accepted | `withdrawalTicks: 0` | no block | none | - | `treatLivestock` lines 1052-1077; `assessTreatmentPrecision` lines 1224-1233 | source-verified | **Fail** |
| Executed | persistent treatment id | `recordTreatment` | `TRT-<herdId>-<startedTick>[-suffix]`; `treat` passes no suffix | two treatments in one tick share an id | `withdrawalCauseView` resolves by id | withdrawal clock rows | - | `src/farmbench/engine/livestock-health.ts#recordTreatment` | source-verified | **Partial** |
| Observable | withdrawal countdown | `get_herd_status`, `get_food_safety_status` | reads the persisted record, never a caller label | - | - | `WITHDRAWAL_ACTIVE` alert, critical wake alert | - | `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` | source-verified | Pass |
| Repeatable | treatment history growth | no pruning of completed courses found | each treat appends | unbounded `treatments[]`; no invariant cap | every gate scans the full list | - | - | `src/farmbench/engine/state/invariants-foundation.ts` (validates precision only) | source-verified | **Partial** |

## Trace narrative

1. The dispatcher validates the generated livestock schema (`validationInputSchema` is the broad
   per-domain migration schema), normalizes aliases, then calls `manageLivestock`.
2. `manageLivestock` resolves the herd, then hands `treat` to `manageLivestockHusbandry`, whose
   action table maps `treat` to `treatLivestock`.
3. `treatLivestock` calls `assessTreatmentPrecision`, resolves the label rule, enforces the label
   withdrawal floor, builds `TreatmentRecord`, appends it to the herd, stamps
   `treatmentPrecision` (last 16), optionally clears mastitis at a curing dose, and optionally
   stamps per-animal withdrawal fields.
4. Sale gates read the same records: `checkLivestockSaleAllowed` for one herd and
   `saleGateForHerd` for the unified gate. `withdrawalTicksRemaining` is the single countdown
   formula `max(0, startedTick + withdrawalTicks - currentTick)`.
5. Nothing posts to the ledger for the treatment itself; the economic cost is the withdrawal time
   and the lost production, not a product charge.

## Defects found in this stage

### FS-37-07 - restricted-product vet script is caller-forgeable

`assessTreatmentPrecision` requires only a non-empty `vetScriptId` string for
`controlled-sedative`. Nothing resolves that id against persisted `extendedSystems.vetScripts`
(the engine already has `vetScriptFor(state, herdId, kind)` and a 7-day validity window). An agent
can invent any string and treat. Severity: High.

### FS-37-05 - unlisted product accepts a zero withdrawal

For a product absent from `TREATMENT_PRODUCT_RULES`, `labelWithdrawalTicks` is 0 and
`precision.withdrawalTicks` is `requestedWithdrawalTicks ?? 48`. With `withdrawalTicks: 0` the
record is stored with zero withdrawal, so every sale gate treats the herd as clean immediately.
Severity: High.

### FS-37-08 - duplicate treatment ids

Two treatments for one herd in one tick both get `TRT-<herdId>-<tick>` because `treat` passes no
suffix. The second precision row replaces the first (filter by `treatmentId`), and the treatments
array carries duplicate ids that the invariant hub does not reject. Severity: Low.

### FS-37-09 - unbounded treatment history

Completed courses are never pruned and no invariant bounds `herd.treatments`; a long season (or a
spam loop of cheap treatments) grows hashed state without limit. Severity: Low.

## Runtime status

Not re-probed. The treat envelope, per-animal scope, overdose extension and the sale countdown were
read in source only.
