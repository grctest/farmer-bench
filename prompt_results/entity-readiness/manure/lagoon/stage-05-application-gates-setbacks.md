# Stage 5 — Application gates and setbacks (`lagoon`)

**Verdict: Pass (with one documented scope gap — F-02).** **Evidence class: source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Exact evidence |
|---|---|---|
| Setback constants | Pass | `MANURE_SETBACK_M = { waterM:30, wellM:30, houseM:90 }` (`manure-application.ts:560-564`); `MANURE_SETBACK_FT = { highQualityWaterFt:200, outstandingIowaWaterFt:800, mitigatedFt:50, ... }` (`:573-579`). |
| Setback gate live on spread | Pass | `manureSetbackCheck` (`manure-application.ts:646-684`) called by `apply_manure` (`tools/registry/manure.ts:559-598`) and by `applyFinishedCompost` (`manure-storage.ts:1013-1071`). |
| Winter ban & state variance | Pass | `manureWinterSpreadAssessment` (`manure-application.ts:204+`), `MANURE_WINTER_RULES` (`:140`), `isWithinProvisionalWinterManureBan` fallback; `manureVarianceActive` (`:182`) accepts only a state-issued `emergency_dnr_variance` stamped for the crop year. |
| Caller-forged values refused | Pass | `animalUnitCapacity`, `snowCoverCm`, `groundFrozen`, `emergencyDnrVariance`, `waterClass`, `incorporatedWithin24hSameDate`, `permanentVegetatedBufferFt`, `hoursToIncorporation` are validated then echoed in `ignoredArgs` or read from field/state (`tools/registry/manure.ts:315-355,374-417,453-495,540-576`). |
| Field nutrient state changes | Pass | `applyNutrients(field.soil, scaled.soilApplication)` + `withOrganicMatter` (`tools/registry/manure.ts:702-710`); compost path `applyNutrients` at `manure-storage.ts:1120-1130`. |
| Real spread work order | **Partial (F-02)** | No `create_manure_spread_work_order` exists; `apply_manure` is a synchronous tool whose description states "application labor, machinery, and cost are not modeled" (`tools/registry/manure.ts:846`). "Insufficient spreader capacity" has no specific rejection code. |
| Nutrients not forged | Pass | `calculateManureNutrients` derives N/P/K from `MANURE_PROFILE_BANDS`/`MANURE_PROFILES` (`manure-application.ts:37-97,456+`); unknown profile → `UNSUPPORTED`, unit validation throws on mismatch (`tools/registry/manure.ts:418-447,681-701`). |

## Complete trace

- **Public tool/action and schema.** `apply_manure` (`tools/registry/manure.ts:837-849`), domain `field_work`, phase `'*'`, order 19. Provider schema generated from `input-schema-fallbacks.json tools.apply_manure` narrowed by the description: `herd_id`, `field_id`, `manure_kg`, `application_method`, `hours_to_incorporation`, `water_class`, `incorporated_within_24h_same_date`, `permanent_vegetated_buffer_ft`, `snow_cover_cm`, `ground_frozen`, `emergency_dnr_variance`, `animal_unit_capacity`, `acres`, `action`.
- **Registration/availability.** Single registration, no `available` predicate; available in every phase. Requires a supported herd with manure and a known field at invoke time.
- **Handler → engine mutation.** `applyManure` validates inputs (`:300-447`), computes efficacy cuts for winter (`:462-515`), frozen ground (`:516-524`), heavy rain (`:525-536`), unknown setback distances (`:577-589`), setback breach (`:590-598`), late incorporation (`:599-611`), unsafe freeboard via `manureStorageSafe` (`:612-633`), and repeat runoff escalation (`:634-644`). Writes a `DrawnApplicationRecord` with `storageDrawn: true` (`:653-680`), applies scaled nutrients to `field.soil` (`:702-710`), draws from herd pool and storage (`:711-719`), and emits a display-only `applicationRules` projection (`:720-780`).
- **Scheduler/Night caller.** No work order. The Night pass skips `storageDrawn` records (`appliedTodayKg`, `manure-storage.ts:539-556`) so the synchronous debit is not repeated.
- **Persisted state & invariants.** `manureApplicationRecords` under `extendedSystems.compliance`; field `soil`; `manureStorage.facilities.levelKg` and `massLedger.appliedKg`. `assertManureApplicationRecordUnits` / unit invariant (`state/manure-invariants.ts:59-...`) and mass conservation (`state/manure-invariants.ts:338-356`) apply.
- **Observation/alert.** `applicationRules` is display-only and sourced from the same engine authorities (`tools/registry/manure.ts:720-780`); `get_manure_applications` and `buildObservation` project persisted records (`observe.ts:3701-3717,3934`); setback/winter breaches become violations sampled by the Night inspection lottery (`compliance.ts` violation kinds).
- **Ledger/NAV settlement.** There is no application labor/machinery charge for `apply_manure` by design; the compost route charges the `applySoilAmendment` per-acre cost once (`soil-amendments.ts:319-354`). Soil N/P/K changes feed the environmental-quality NAV bucket (`scoring.ts#environmentalQualityBreakdown`) — no direct cash credit from caller values.
- **Exact source symbols.** `manureSetbackCheck`, `MANURE_SETBACK_M`, `MANURE_SETBACK_FT`, `manureSetbackMetres`, `manureWinterSpreadAssessment`, `manureVarianceActive`, `calculateManureNutrients`, `applyNutrients`, `DrawnApplicationRecord`.

## Note (F-02)

The "insufficient spreader capacity" failure mode named by the prompt has no live guard for lagoon manure: spreading is a direct state mutation, and machinery/labour are explicitly not modelled by `apply_manure`. The gap is documented in the tool description, not an advertised-but-dead capability; see `findings-and-fixes.md`.
