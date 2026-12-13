# Stage 2 - Cull signals

Are cull class, weight/condition value, dry-off timing, SCC and lateness state-derived, and can caller labels only worsen the quote?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/action | Engine | Persisted | Observation | Ledger | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Cull class | read + sell | `cullClassForHerd(herd)` (prime, dairy_cow, open_cow, aged_sow, lame_ewe, spent_hen) with `monthsLate` and reason | herd state | `sales.culls[].cullClass/monthsLate/reason` | - | `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` | source-verified |
| Weight/condition | - | `cullValueCents(weightKg, priceCentsPerKg, conditionScore)` with condition factor 0.6..1.0 over scores 1..5 | `avgWeightKg`, `conditionScore` | quote | - | `src/farmbench/engine/livestock-breeding.ts#cullValueCents`, `#DEFAULT_CULL_WEIGHT_KG` | source-verified |
| Price curve | - | `cullPriceCurve({cullClass, basePriceCentsPerHead, monthsLate})` | - | quote | - | `src/farmbench/engine/livestock-ration.ts#cullPriceCurve` | source-verified |
| Dry-off timing | - | `shouldDryOff(daysInMilk, dryPeriodDays)` and `dairyDryOffDue` (day 245) | lactation day | herd detail | - | `src/farmbench/engine/dairy-operations.ts#shouldDryOff`, `src/farmbench/engine/calibrated-livestock.ts#dairyDryOffDue` | source-verified |
| Caller class | `manage_livestock action=sell` | caller `cullClass` accepted only when its discount is worse than the state class; otherwise rejected into `rejectedCullArgs` | - | result | - | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` | source-verified |
| Caller lateness | same | caller `monthsLate` only raises, never lowers, the state value | - | result | - | same | source-verified |
| Caller price | same + `cull_livestock` | `priceCentsPerHead`/`priceCentsPerKg` echoed as ignored | - | `ignoredArgs` | - | same, `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | source-verified |
| Procedure history | sale | `procedureAdjustedSaleCents(base, procedureSaleMultiplier(...))` and welfare multiplier | `herd.procedures` | quote | - | `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD` | source-verified |

## Assessment

The quote is fully state-derived. Caller cull class and lateness can only worsen it (`CULL_CLASS_DISCOUNT` comparison and `Math.max`), and caller prices never settle. The cull quote is explicitly labelled for the sell outlet (`enablingTool: 'manage_livestock action:sell'`), so it is not a promise for `cull_livestock` (see F3). No finding at this stage.
