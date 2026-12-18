# Findings and fixes — manure management plan (`mmp`)

**Evidence:** every open finding below is **source-verified** against current `src/`; no runtime probe, no `bun test`, no live model/provider. Severity rubric (prompt §6): Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

## Severity summary

| Severity | Count | IDs |
|---|---:|---|
| Critical | 0 | — |
| High | 2 | MMP-H1, MMP-H2 |
| Medium | 4 | MMP-M1, MMP-M2, MMP-M3, MMP-M4 |
| Low | 8 | MMP-L1, MMP-L2, MMP-L3, MMP-L4, MMP-L5, MMP-L6, MMP-L7, MMP-L8 |
| **Total** | **14** | |

---

## MMP-H1 (High) — Advertised emergency winter-spread variance has no in-run writer

**Where.** `src/farmbench/engine/manure-application.ts#manureVarianceActive:182-192` reads `state.extendedSystems?.manureVariances` and requires `variance.kind === 'emergency_dnr_variance'` and `issuedYearIndex === yearIndex`. The seam is declared at `manure-application.ts:166-173` and `manure-storage.ts:54,80-86`, validated at `state/invariants-extra.ts:2983-3004`, and consulted by both live applicants: `tools/registry/manure.ts#applyManure:483-494` (caller boolean echoed in `ignoredArgs` at `:479-482`) and `engine/manure-storage.ts#applyFinishedCompost:1072-1097`. A repository-wide search finds **no assignment** to `manureVariances` and no writer tool, scenario or Night hook.

**Why it matters.** `lat.md/environmental-systems.md#Manure application` and the `apply_manure` tool description (`tools/registry/manure.ts:846`) call the state-issued DNR variance the *sole* exemption from the snow-covered/frozen-ground ban for liquid CFO manure above 500 AU — exactly the MMP facility's profile. In a 365-day run no agent can lawfully lift the 0.5 efficacy cut or clear the `manure_window` violation, so an advertised capability is dead and the observation cannot honestly report `varianceActive`. High under "advertised capability dead / materially misleading".

**Exact fix.**
1. In `src/farmbench/engine/manure-application.ts`, export `issueManureVariance(state: FarmState, clock: SimClock, id: string): FarmState` that appends `{ id, kind: 'emergency_dnr_variance', issuedYearIndex: clock.yearIndex, issuedDay: clock.day }` to `extendedSystems.manureVariances`, rejecting duplicate ids and out-of-year stamps using the same bounds as `state/invariants-extra.ts:2983-3004`.
2. In `src/farmbench/tools/registry/compliance.ts#file_report` (branch near `:512-547`), add `report_type='manure_variance'`: verify a persisted regulator-evidence condition from state (do not trust a caller boolean), call `issueManureVariance`, return `OK` with the variance id and `enablingTool: 'get_mmp_status'`; on failure return a registered domain code.
3. In `src/farmbench/engine/observe.ts#manureReadinessObservation` and `tools/registry/manure.ts#applicationRules.winterSpread` (`:769-779`), publish `varianceActive: manureVarianceActive(state, clock.yearIndex)`.
4. Add `manure_variance` to the `file_report` description and to `REQUIRED_TOOL_ARGS` alternatives for the variance id if a caller supplies one.

**Positive regression.** State containing a current-year `emergency_dnr_variance` → `manureVarianceActive(state, yearIndex) === true`; `apply_manure` / `applyFinishedCompost` on a frozen >500-AU liquid field leave `efficacyFactor` at 1, record no `manure_window` violation, and observation shows the variance id.

**Negative regression.** With no persisted variance, passing `emergency_dnr_variance:true` is echoed in `ignoredArgs`, efficacy is halved, a `manure_window` violation is recorded, and `manureVariances` stays absent; a duplicate variance id is rejected with unchanged state hash.

---

## MMP-H2 (High) — NAV double-counts the already-paid MMP filing fee

**Where.** `src/farmbench/engine/scoring-nav-helpers.ts#complianceLiabilityNavValueCents:64-73` sums `filing.feeCents` for every filing with `recordsRetainedThroughYearIndex >= state.clock.yearIndex`. `src/farmbench/engine/scoring.ts#computeDetailedNav:835-837` adds that value to `obligations`, and `navLiabilityTotalCents:1405-1407` sums `debt + obligations`. The filing handler already debited the identical fee from cash and posted a balanced `professional_fees`/`cash` entry (`src/farmbench/tools/registry/compliance.ts:209-216,245-261`).

**Why it matters.** Cash falls by the fee at filing, so NAV already reflects the payment once. Carrying the same amount as a liability for the five-year retention window understates NAV by the full paid fee (25,000¢ initial, plus annual fees and the construction-permit quote) for every retained filing. This is a materially misleading economic result on the scored entity, not money minting (it only depresses the score). The audit bucket is *outside* the raw NAV sums by design (`lat.md/scoring.md:37-43`), but the `obligations` term is inside `navLiabilityTotalCents`, so the double count is real.

**Exact fix.**
1. Change `complianceLiabilityNavValueCents` in `src/farmbench/engine/scoring-nav-helpers.ts` to carry **only unpaid** exposure: skip a filing when its fee is already settled in the ledger/plan (e.g. add an explicit `feePaid: boolean` to `ManureManagementPlanFiling` in `src/farmbench/engine/state/manure-state.ts:88-100`, set it at `tools/registry/compliance.ts:186-208`, and filter `filing.feePaid !== true`).
2. If no new field is acceptable, remove the `complianceLiabilityNavCents` term from the `obligations` sum at `src/farmbench/engine/scoring.ts:836-837` and keep the value only as the optional audit sub-bucket (already declared at `:860`).
3. Update `NAV_BUCKET_PRODUCERS`/basis labels in `scoring.ts:224-230` and `lat.md/scoring.md#Optional NAV buckets…` only after the authority change (documentation edit is a follow-up, not part of this audit).

**Positive regression.** After `file_report(report_type=mmp_initial)` debits 25,000¢ cash, `get_nav_breakdown` shows `complianceLiabilityNavCents === 0` (or the unpaid portion only) and `navLiabilityTotalCents` matches `debt + obligations` with no fee double-counted.

**Negative regression.** A genuinely unpaid fee exposure (if the seam is extended) is still carried once and drops out exactly when `recordsRetainedThroughYearIndex < clock.yearIndex`; replaying the same filing produces no second ledger posting or NAV delta.

---

## MMP-M1 (Medium) — Filing and fee collection are provisional local simulation only

**Where.** `src/farmbench/engine/manure-management.ts:304-306` returns `feeCollection: 'implemented_provisional_simulation_only'`, `filingWorkflow: 'simulation_recorded_unverified'`, `externalSubmission: 'not_performed'`; `src/farmbench/tools/registry/compliance.ts:266-267` echoes `feeAssessment: 'provisional_unverified'`, `externalSubmission: 'not_performed'`; the filing state stores `submissionStatus: 'simulation_recorded_unverified'` (`state/manure-state.ts:99`, `tools/registry/compliance.ts:207`).

**Why it matters.** The MMP is a legal filing; the engine quotes fees, records a plan and posts cash, but never submits or verifies anything. The disclosure is honest (so not "materially misleading"), but for an audit of MMP compliance it is a major compliance gap: an agent cannot complete the real-world duty even though the simulated loop is complete.

**Exact fix.** Either (a) add a state-bound verification path mirroring `certifications.ts#certificationEvidenceCorroborated` — e.g. a regulator inspection check that corroborates `filings[].manureApplicationRecordIds` and `animalUnitCapacity` against persisted records before flipping `submissionStatus` to a verified literal; or (b) keep the fields and add an explicit `legalCompliance: false` plus a `complianceScope: 'provisional_simulation'` marker on `get_mmp_status`/`file_report` readouts so no consumer can claim legal MMP compliance.

**Positive regression.** With a corroborating inspection record, a filed plan reports verified submission; without one, the plan stays `simulation_recorded_unverified`.

**Negative regression.** An unfiled or uncorroborated plan cannot be reported as compliant; no external side effect or free NAV credit is created.

---

## MMP-M2 (Medium) — Published `manure_storage` waste duty is never charged

**Where.** `src/farmbench/engine/waste-system.ts#DUTY_COST_CENTS.manure_storage = 8_000` (`:115`), `WASTE_DUTY_KINDS` (`:89-103`), `WASTE_DUTY_REGULATIONS.manure_storage` (`:850-853`, regulation `nutrient_management_plan`, "required freeboard held before spring; no topping over"). `advanceWasteNightTick` only pushes `spill_cleanup` and `dead_stock` into `missedDuties` (`:683-708`). Live `chargeWasteDuty` callers are `tools/registry/operations.ts:259` (`container_return`), `:410` (`spill_cleanup`), `waste-system.ts:724` (sampled inspection) and `:1049` (`chemical_disposal`) — none for `manure_storage`.

**Why it matters.** A documented duty with a published price and regulation is advertised to inspectors and agents but has no settlement consequence. The physical freeboard consequence is live through `manureAlerts` and the 8,000¢ overflow fine, so this is not money minting, but it is a materially misleading compliance gap adjacent to the MMP freeboard duty.

**Exact fix.** In `src/farmbench/engine/waste-system.ts#advanceWasteNightTick`, add a freeboard condition to `missedDuties` — e.g. `if (freeboardBreached) missedDuties.push('manure_storage')`. Avoid the existing import cycle (`manure-storage.ts` imports `manureStorageSafe` from `waste-system.ts`) by passing a boolean `freeboardBreached` into `advanceWasteNightTick` from `src/farmbench/engine/finance/lending-night.ts:126`-adjacent wiring, where both modules are available, or by moving `manureStorageSafe` to a neutral helper. Let the existing sampled-duty loop charge once per day via `wasteChargeOnceKey`, and skip the duty when a `MANURE_OVERFLOW` mark was stamped that same day so one event is not fined twice.

**Positive regression.** A facility above its freeboard threshold at Night yields exactly one `WASTE_INSPECTION` notice naming `manure_storage` and one 8,000¢ `utilities`/`cash` posting when sampled.

**Negative regression.** The same Night replayed with the same stamps produces no second charge; a facility with adequate freeboard never adds `manure_storage` to `missedDuties`.

---

## MMP-M3 (Medium) — `apply_manure` exported schema declares no required arguments

**Where.** `src/farmbench/tools/registry/manure.ts#manureToolEntries` order 19 has only a `description` (no hand-written `inputSchema`), so `src/farmbench/tools/registry.ts#fallbackInputSchema` generates the provider surface. `REQUIRED_TOOL_ARGS` (`tools/registry.ts:491-608`) has **no** `apply_manure` entry, although the description (`:846`) says `herd_id`, `field_id`, `manure_kg` and `application_method` are required. An empty call passes boundary validation and reaches `applyManure`, which returns domain `UNKNOWN_FIELD` (`tools/registry/manure.ts:224-226`) instead of a named-path `VALIDATION_ERROR`.

**Why it matters.** A schema-driven agent cannot tell which arguments are mandatory, and a malformed call is misclassified at the domain layer rather than the boundary. This is material agent friction on the single most important manure action (land return), so Medium despite being schema-only.

**Exact fix.** Add to `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`:
`apply_manure: [['herdId','herd_id'], ['fieldId','field_id'], ['manureKg','manure_kg'], ['applicationMethod','application_method']]`. The generated schema and `validateToolArgs` then pick it up automatically (cf. `plant_field`, `spray_field` entries at `:496-505`).

**Positive regression.** A call with all four canonical or snake_case keys reaches `applyManure` and settles a manure application.

**Negative regression.** An empty call is refused at the dispatcher with `VALIDATION_ERROR` and a named required path, leaving `state` unchanged.

---

## MMP-M4 (Medium) — Stored facility mass cannot be direct-spread once the herd pool is empty

**Where.** `src/farmbench/tools/registry/manure.ts#applyManure:255-262` checks `manureKg > herd.manureKg + 1e-9 → INSUFFICIENT_INVENTORY` before any storage draw (`:719`). Stored mass is an independent authority after the herd is sold (`src/farmbench/engine/manure-storage.ts#haulManure:767-770`, `#buildCompostPile:879-882`).

**Why it matters.** A facility full of manure behind an empty herd has no direct land-return path; the only recovery is `pile → turn×3 → cure 60 d → apply`, which may exceed the horizon for late-season mass. MMP's design/freeboard AU is partly made of that stored capacity, so the land-return leg of the loop is partial. No money or nutrients are minted.

**Exact fix.** In `src/farmbench/tools/registry/manure.ts#applyManure`, accept an optional `source`/`facilityId` argument (add both spellings to `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME['apply_manure']` and regenerate `input-schema-fallbacks.json`). When `source === 'storage'`, resolve available mass from `manureStorageFor(state).facilities` (`levelKg`, filtered by `facilityId`) instead of `herd.manureKg`, call `drawManureFromStorage(state, manureKg, 'applied', facilityId)` without `removeManureFromPool`, and echo the chosen `source` in `data`. Keep the existing herd-pool path unchanged.

**Positive regression.** Register a 10,000 kg facility, fill it at Night, zero the herd pool, then `apply_manure` with `source:'storage'`, `facilityId`, `manureKg:500`, `fieldId`, `applicationMethod:'immediate_incorporation'` → `OK`, field soil N/P/K rise, facility level drops 500 kg, one `DrawnApplicationRecord` stamped `storageDrawn: true`.

**Negative regression.** Request `manureKg > facility.levelKg` with an empty herd pool → `INSUFFICIENT_INVENTORY`, unchanged facility level and soil, no ledger entry.

---

## MMP-L1 (Low) — Published 500 AU threshold is implemented as a strict `>`

**Where.** `src/farmbench/engine/manure-management.ts#mmpApplicable:144-146` returns `animalUnits > MMP_ANIMAL_UNIT_THRESHOLD`; at exactly 500 AU `classification` is `safo_exempt` and filing is refused (`tools/registry/compliance.ts:78-89`). The invariant also rejects a filing whose `animalUnitCapacity` is not `mmpApplicable` (`state/manure-invariants.ts:215`). The readout says "at or above the 500 AU threshold" (`tools/registry/manure.ts:750`), and the prompt treats 500 as the trigger.

**Why it matters.** A boundary farm at exactly 500 AU is treated as exempt despite the published threshold and the readout wording — a localized correctness/consistency issue.

**Exact fix.** Either change `mmpApplicable` to `animalUnits >= MMP_ANIMAL_UNIT_THRESHOLD` (and re-check the calibrated framework's "over 500 AU" wording), or keep `>` and change the readout string to "above the 500 AU threshold" plus an explicit `thresholdComparison: '>'` field on `manureManagementStatus`. Apply the same comparison consistently in `mmpApplicable` and the invariant.

**Positive regression.** 500 AU → `mmp_required` (or, if `>` is retained, status explicitly discloses `thresholdComparison: '>'`). **Negative regression.** 499 AU stays `safo_exempt` in both variants.

---

## MMP-L2 (Low) — `manage_manure` snake-case id aliases are unreachable through the exported schema

**Where.** `src/farmbench/tools/registry/manure-storage.ts#MANURE_ARG_SCHEMA:36-48` is `additionalProperties: false` with camelCase `facilityId`/`windrowId`/`fieldId` only. The handler accepts `stringArgAny(input, 'facilityId','facility_id')` / `'windrowId','windrow_id'` / `'fieldId','field_id'` (`:186,263,305,331,345-346`). `field_id` is in `TOOL_ARG_ALIASES` (`src/farmbench/tools/registry-types.ts:276`), but `facility_id` and `windrow_id` are not. `aliasExpandedSchema` (`tools/registry.ts:416-432`) therefore does not add them, and dispatcher validation rejects them before the handler runs.

**Why it matters.** Localized schema drift: canonical camelCase works; an agent following the handler's accepted snake spellings gets `VALIDATION_ERROR` with no state change.

**Exact fix.** Add `facility_id: { type:'string', minLength:1 }` and `windrow_id: { type:'string', minLength:1 }` to `MANURE_ARG_SCHEMA`, and add `facility_id:'facilityId'`, `windrow_id:'windrowId'` to `TOOL_ARG_ALIASES` in `tools/registry-types.ts` so `normalizeToolArgKeys` mirrors them. Alternatively delete the two dead fallbacks consistently in both files.

**Positive regression.** `invokeTool('manage_manure',{action:'register',facility_id:'pit-a',kind:'pit',capacityKg:13000})` validates and registers; `action:'turn', windrow_id:'COMPOST-…'` validates and turns.

**Negative regression.** An unknown key (`facilityIdx`) is still rejected with `VALIDATION_ERROR` and unchanged state; an explicit camelCase id wins when both spellings are supplied.

---

## MMP-L3 (Low) — `manage_manure action=register` drops the computed cost from its result

**Where.** `src/farmbench/tools/registry/manure-storage.ts:198-203` returns `{ state, code:'OK', data:{ facilityId } }`, discarding `registerManureFacility`'s `data.costCents` (`src/farmbench/engine/manure-storage.ts:389`).

**Why it matters.** The facility is priced state (0.4–1.2¢/kg of capacity); cash and NAV reflect the charge, but the agent cannot corroborate the price from the tool result.

**Exact fix.** Return `data: { facilityId, costCents: result.data.costCents }` from the `register` case; leave the failure branch unchanged.

**Positive regression.** Registering a 10,000 kg pit returns `costCents: 12000` and cash falls by 12,000¢. **Negative regression.** `capacityKg:0` or insufficient cash → `VALIDATION_ERROR`/`INSUFFICIENT_FUNDS`, no facility and no reported cost.

---

## MMP-L4 (Low) — "Insufficient spreader capacity" has no live guard

**Where.** `src/farmbench/tools/registry/manure.ts#applyManure:215-832` and `src/farmbench/engine/manure-storage.ts#applyFinishedCompost:985-1153` contain no spreader/implement capacity check; the `apply_manure` description states "application labor, machinery, and cost are not modeled" (`:846`). `registry-work-orders.ts` mentions `spreaderId` only in the fertilizer path (`:1567-1573`).

**Why it matters.** Stage 8 enumerates insufficient spreader capacity as a required failure mode; today a spread succeeds regardless of spreader availability. The absence is honestly disclosed, so it is localized drift rather than hidden state or money minting.

**Exact fix.** Either add an optional `spreaderId` argument to `apply_manure`'s schema and gate it through the machinery capability/capacity authority used by `createFertilizerWorkOrder` (`registry-work-order-lime.ts#createLimeVraWorkOrders` pattern), returning `PRECONDITION_FAILED` with `enablingTool: 'configure_machine'|'hire_contractor'`; or, if the product decision remains "not modeled", add `not_modeled: ['spreader_capacity','application_labour']` to the `apply_manure` result data so the absence is machine-readable.

**Positive regression.** With a free, capable spreader, a spread settles and records machine use once. **Negative regression.** No capable spreader → `PRECONDITION_FAILED` with an actionable tool, field soil and storage level unchanged.

---

## MMP-L5 (Low) — Night dead-stock overdue gate uses a fixed midpoint severity

**Where.** `src/farmbench/engine/waste-system.ts#advanceWasteNightTick:689` calls `deadStockDeadlineHours(0.5)` (24 + 48×0.5 = 48 h) for every herd. The state-derived authority `deadStockConditionSeverity({healthPct, diseaseSeverity})` is live elsewhere (`livestock-husbandry.ts:1568-1572`, `observe-views.ts:1601-1609`, `predation.ts:833-837`) and feeds 24–72 h deadlines (`waste-system.ts:379-389`).

**Why it matters.** A sick/infected animal's 72 h deadline can be flagged overdue and sampled for a duty charge at 48 h, while a healthy animal's 24 h deadline is treated too leniently. This is a materially mistimed compliance consequence in the waste/MMP-adjacent inspection path.

**Exact fix.** In `advanceWasteNightTick`, compute the deadline per herd: `const severity = deadStockConditionSeverity({ healthPct: herd.healthPct, diseaseSeverity: herd.disease?.severity }); const deadlineHours = deadStockDeadlineHours(severity);` and use it in the `deadStockOverdue` comparison (`:690-706`), replacing the single fixed `deadlineHours`.

**Positive regression.** A sick herd (severity 1) with a death 60 h old is not added to `missedDuties`; a healthy herd (severity 0) with a death 30 h old is. **Negative regression.** No death or completed disposal leaves `dead_stock` absent; replaying the same Night does not charge twice.

---

## MMP-L6 (Low) — Section-1 "single table loads MMP" premise is stale

**Where.** `MANURE_STORAGE_KINDS` (`manure-storage.ts:89-93`) = `pit|lagoon|stockpile`; `WASTE_DUTY_REGULATIONS` (`waste-system.ts:814-866`) has `manure_storage → nutrient_management_plan` but no 25,000¢/15¢/AU row; `MANURE_PROFILE_BANDS` (`manure-application.ts:37-66`) holds species nutrient profiles. The fee/retention authority is `manure-management.ts:17-28,63-76` and the filing writer is `file_report(report_type=mmp)` (`tools/registry/compliance.ts:483-517`).

**Why it matters.** A consumer (or the audit prompt) resolving `manure management plan` across those three tables finds no such row and may conclude the entity is unregistered. It is a documented identity split, not a runtime defect — the prompt's historical M-06 caveat.

**Exact fix.** Add a crosswalk in `src/farmbench/engine/manure-management.ts` exporting `MMP_AUTHORITY = { feeConstants, retentionYears, filingTool: 'file_report', storageKindRelation: 'AU capacity input' }` and reference it from `lat.md/environmental-systems.md#Manure management` (documentation edit as a follow-up); no source behavior change is required.

**Positive regression.** One lookup by `mmp` resolves the fee constants, retention, filing tool and the AU-capacity relationship to storage kinds. **Negative regression.** An unknown duty/kind id still returns `VALIDATION_ERROR`/`unknown_manure_facility` rather than a silent default.

---

## MMP-L7 (Low) — `get_mmp_status` description and engine README are stale

**Where.** `src/farmbench/tools/registry/compliance.ts:782` says the read-only status "does not file plans or charge fees"; `src/farmbench/engine/README.md:166` says "MMP filing and fee collection remain unimplemented". Current `file_report(report_type=mmp|mmp_initial|mmp_annual_update)` (`tools/registry/compliance.ts:503-510`) and `fileManureManagementPlan:65-277` implement both.

**Why it matters.** Localized documentation drift: the provider-facing description understates the available capability, so an agent may never discover the filing tool from `get_mmp_status`.

**Exact fix.** Update the `get_mmp_status` description to point at `file_report(report_type='mmp'|'mmp_initial'|'mmp_annual_update')` for filing/fee payment, and update `src/farmbench/engine/README.md:166` to state that filing and fee collection are implemented as provisional local simulation records with `externalSubmission: 'not_performed'`. No logic change.

**Positive regression.** The `get_mmp_status` result or description names the filing tool; a provider can follow it to a filed plan. **Negative regression.** The read tool still posts no ledger entry and `get_mmp_status` remains read-only.

---

## MMP-L8 (Low) — `waterClass` / `permanentVegetatedBufferFt` can be silently ignored when the field already carries a stamp

**Where.** `src/farmbench/tools/registry/manure.ts#applyManure:374` takes `waterClass` from `field.waterClass` (`:541-556`), and the ignored-argument loop echoes a caller `waterClass`/`permanent_vegetated_buffer_ft` only when `stamped` is false — i.e. when the field has **no** persisted stamp. If the field already has `waterClass` or `permanentVegetatedBufferFt`, a caller-supplied value is discarded without appearing in `ignoredArgs`. `lat.md/tool-domains.md#Ignored argument policy:57` requires every declared argument to be honoured, echoed or rejected.

**Why it matters.** Localized trust-boundary drift: the state-derived value is still the authority (no forgery succeeds), but an agent cannot see that its argument was discarded, so the readout can look like the caller's value was applied.

**Exact fix.** In `src/farmbench/tools/registry/manure.ts#applyManure`, push `waterClass` to `ignoredArgs` whenever `hasArg('waterClass','water_class')` is true and the caller value differs from the state-derived `field.waterClass`, and likewise for `permanentVegetatedBufferFt` when it differs from `field.permanentVegetatedBufferFt`. Keep `incorporatedWithin24hSameDate` and `emergencyDnrVariance` behaviour (always echoed) unchanged.

**Positive regression.** With a field stamped `high_quality`, a call passing `water_class:'ordinary'` returns `ignoredArgs` containing `waterClass` and the setback still uses 200/50 ft from state. **Negative regression.** With no field stamp, the existing echo path still reports the discarded value; an honoured `hours_to_incorporation` never appears in `ignoredArgs`.

---

## Resolved since prior audit

The prior report in this folder (F-01…F-04) and the prompt's "Current implementation notes" preserve caveats that are **historical**. Each was re-derived from current `src/`; none is re-reported as open unless noted.

| Historical ID | Status now | Current source evidence |
|---|---|---|
| Prior F-03 / prompt M-04 — no field-scout facility read | **Resolved** | `tools/registry/field-work.ts#scout_field:973-985` publishes `manureStorage[{facilityId,fillFraction,daysToFull}]` + `manureStorageEnablingTool:'manage_manure'`; `observe.ts#manureReadinessObservation:3847-3952` publishes per-facility fill/freeboard/daysToFull/fine and the storage-kind fine table. **source-verified** |
| Prior F-04 / prompt M-05 — invariant hardcodes 12/12/24 caps | **Resolved** | `state/manure-invariants.ts:8-11,358-361` and `state/invariants-extra.ts:70-74,1398-1401` import and assert `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS`, `MAX_MANURE_HAULS` from `manure-storage.ts:111-113`. No literal caps remain in those checks. **source-verified** |
| Prompt M-01 — construction-review codes map to `file_report` | **Resolved** | `observe-alerts.ts:4514-4515` maps `CONSTRUCTION_REVIEW_OVERDUE|REQUIRED` → `file_report`; `tools/registry/compliance.ts:512-547` records a passed review for `report_type='construction_review'`. **source-verified** |
| Prompt M-02 — filing invariant checks `Array.isArray` only | **Resolved** | `assertManureManagementPlanState` (`state/manure-invariants.ts:128-320`) validates every filing field, dates, retention stamp, record refs and history consistency, not just array-ness. **source-verified** |
| Prompt M-03 — facility condition decays and NAV prices it | **Resolved** | `finance/structure-wear-night.ts:12,33-49` decays 0.5%/30 days via `finance-system.ts:161`; `scoring.ts:789-796` adds `manureFacilityNavValueCents` once to `structures` (`scoring-nav-helpers.ts:46-58`). **source-verified** |
| Prompt M-06 — stale table premise | **Partially resolved / re-reported** | Docs correctly separate the authorities, but the section-1 premise still names the three wrong tables; re-reported as MMP-L6. **source-verified** |
| Prompt MMP-04 — NAV counts already-paid filing fee as liability | **Still open** | `scoring-nav-helpers.ts#complianceLiabilityNavValueCents:64-73` + `scoring.ts:835-837`; re-reported as MMP-H2. **source-verified** |
| Prior F-01 — provisional/unverified fees and filings | **Still open** | `manure-management.ts:304-306`; re-reported as MMP-M1. **source-verified** |
| Prior F-02 — strict 500 AU threshold | **Still open** | `manure-management.ts#mmpApplicable:144-146`; re-reported as MMP-L1. **source-verified** |
| Prompt "Night path live / guardrail helpers live / single generation authority with labelled estimators / setbacks-winter gates live / no runtime probe claimed" | **Confirmed current** | `finance-system.ts:186`; `finance/lending-night.ts:126`; `manure.ts:617-633` & `manure-storage.ts:1199-1213`; `manure-storage.ts:568,697` & `tools/registry/manure-storage.ts:219-222`; `manure.ts:499-611` & `manure-storage.ts:1052-1097`. **source-verified** |

`CHANGELOG.md` entries describing earlier remediation waves are **committed-artifact** evidence only; they were not used to establish current status, and no runtime result is claimed from them.
