# Stage 5: Control installation

## Auditor stance

Persona recorded for this entity: seed `farmbench-audit-049-deer` (analysis seed only, not executed), ruleset `standard`, opening scenario = planted host crop with positive cash and no existing wildlife seam, horizon = 365 days / M-A-E-N phases. The animal is treated as pressure and damage state, not a strategy.

**Stage verdict: Functional with advisory payback.** Evidence class for all rows below: source-verified unless noted. Runtime behavior was not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Catalogue | WILDLIFE_CONTROLS (wildlife.ts:89-126); wildlifeControlCatalogue (:166-184) | source-verified | `deer_fence` 5200c/acre, eff 0.78, 365 d, habituation 0; `repellent` 900c/acre, eff 0.38, 30 d, habituation 0.009 |
| Handler | installWildlifeControl (wildlife.ts:570-662) | source-verified | validates field/product, filters active controls, duplicate check, cap 4, cash check, optional payback, unique WC id, ledger post, seam update |
| Cost | wildlife.ts:593-596 | source-verified | cost = max(1, round(field.acres x costCentsPerAcre)); For a 40-acre corn field: repellent cost 40x900=36,000c; deer_fence 208,000c. |
| Habituation/expiry | controlEfficacy (wildlife.ts:262-281) | source-verified | deer_fence has zero habituation but expires after 365 d; repellent habituates 0.009/day and expires after 30 d |
| Suppression | wildlifeDamageRemainingForSpecies (:357-376) | source-verified | active species-targeting control reduces damage by its efficacy; non-targets ignored |
| Cap | MAX_WILDLIFE_CONTROLS_PER_FIELD = 4 (:132) | source-verified | RECORD_CAP_EXCEEDED before ledger post |


## Complete trace (all gates, source-verified)

| Gate | Evidence |
|---|---|
| Exposed | `wildlifeToolEntries` (src/farmbench/tools/registry/wildlife.ts:24) declares exactly three entries: `scout_wildlife` (order 91.1, domain `field_work`, phase `M/A/E`, action `scout_wildlife`), `install_wildlife_control` (91.2, `field_work`, `M/A/E`), `get_wildlife_status` (91.3, `field_work`, phase `*`, `readOnly`). Imported at src/farmbench/tools/registry.ts:99 and spread at :147; `TOOL_REGISTRY` (:578) sorts and asserts unique names (:635-644). `providerVisibleTools` (:736) hides only `placeholder === true`; none of the three are placeholders. `exportToolSchemas` (:802) publishes their schemas. No duplicate or shadow registration found. |
| Reachable | `availableToolsForState` (src/farmbench/tools/registry.ts:714) filters by phase then `available`/`prerequisite` and the `LIVESTOCK_ONLY_TOOLS` set (:701); the wildlife tools declare none of these, so `scout_wildlife`/`install_wildlife_control` are callable in M/A/E and `get_wildlife_status` in all phases. Aliases `noiseMultiplier`/`noise_multiplier` are declared at src/farmbench/tools/input-schema-fallbacks.ts:95-96; `normalizeToolArgKeys` is src/farmbench/tools/registry-types.ts:325. Only real prerequisites are cash for the two paid tools and a valid field id. |
| Executed | Dispatcher path src/farmbench/runner/dispatcher.ts:832 (`invokeTool`), :857 (`invokeToolInternal`), :915 (`invokeToolCore`); argument validation src/farmbench/runner/tool-validation.ts:39. Handlers are inline in src/farmbench/tools/registry/wildlife.ts:34 (scout), :110 (install), :149 (status) and call engine functions directly — no work orders or Night calls are needed for install/scout. |
| Effective | Scout mutates `field.wildlife.observations` via `recordWildlifeObservation` (wildlife.ts:668) and posts a debit `crop_protection`/credit `cash` entry (:73-85). Install mutates `field.wildlife.controls` and posts a debit/credit pair (wildlife.ts:619-651). Damage reaches persisted crop state through `wildlifeFieldFactor` (wildlife.ts:430) -> `fieldPestQuality(..., wildlifeFactor, ...)` (agronomy.ts:571,589-590,1171) -> `advanceFieldCrop({ pestQuality: pestQ })` (agronomy.ts:1516) -> phenology quality accumulation (phenology.ts:788-904). |
| Observable/recoverable | `get_wildlife_status` (registry/wildlife.ts:149) publishes observed pressure, age, staleness, last values and each control's efficacy/threshold/net benefit. `wildlifeAlerts` (wildlife.ts:710) emits species, pressure, severity and an enabling tool; top-level catalogue is at observe.ts:550-561 and :597. Rejections are specific codes: `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `BELOW_ECONOMIC_THRESHOLD` (only when the caller opts in). |
| Settled/durable | Both paid tools use `postLedgerEntry` (ledger.ts) and derive `finance.cashCents` from `accountBalanceCents(ledger,'cash')`. `field.wildlife` is a persisted seam (field-state.ts:223, 345-363). `src/farmbench/engine/tick.ts` contains no wildlife-specific mutation, so no tick path was found that clears the seam (source-verified non-interference); runtime survival across a tick was NOT probed. |
| Repeatable/economical | Pressure is seeded by `rngPhaseCoordinate(...,'wildlife',...)` and `uniform(seed,'wildlife',day,phase,index)` (wildlife.ts:203-221); controls decay by day (`:262-281`). Repeat-season determinism follows from source; a fixed-seed 365-day run was NOT executed (no operator authorization). |
| Evidence class | Every statement above is **source-verified** by direct file read. **No runtime probe was run.** Earlier audit folders are **historical** and were not used to establish status. |

## Findings that apply to this stage

See `findings-and-fixes.md` for IDs, exact fixes and regression scenarios; stage-local items are listed below.


## Stage-specific trace

The public install handler (tools/registry/wildlife.ts:110-136) validates the control id then delegates to installWildlifeControl. It returns economicPaybackAdvisoryOnly true in current dispatch because the tool does not set requireEconomicPayback. Duplicate check ignores expired controls, so re-install after expiry is an actionable recovery path.

## Stage findings and fixes

- WLD-deer-05 (High): advisory payback; add enforcement flag at src/farmbench/tools/registry/wildlife.ts:117-122.
- WLD-deer-06 (Medium): wildlifeTreatmentDecision netBenefit is per-acre while installWildlifeControl cost scales with acres; returned netBenefitCentsPerAcre can misprice multi-acre fields. Fix: multiply decision loss by field.acres (or label explicitly) at wildlife.ts:338-342,601-606.

## Positive / negative regression scenarios

- Positive: a planted host field with the published seed yields the expected species-pressure and control behavior recorded above.
- Negative: an unplanted or non-host field returns wildlife factor 1 and an all-zero observation; a blocked install leaves cash and ledger unchanged.
- Probe status: **not run** (no public-dispatcher authorization); all conclusions are source-derived.
