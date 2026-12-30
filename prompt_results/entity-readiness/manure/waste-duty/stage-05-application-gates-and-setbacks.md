# Stage 5 — Application gates and setbacks

_Evidence as of 2026-12-29. Seed `waste-duty-audit-2026`, ruleset `standard`, standard opening, horizon 365 days. Source-only; no runtime probe._

## Verdict

**Partially functional.** `manureSetbackCheck`, `manureWinterSpreadAssessment` and `manureVarianceActive` are real, live authorities called by `apply_manure` and `applyFinishedCompost`, and they change the field's nutrient state through an efficacy factor and a recorded violation. They are **not** hard prohibitions: land application is "free will with fines" (applied at reduced efficacy and flagged for inspection), and no spread work order or spreader capacity exists. The `waste duty` entity itself owns no application gate.

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| `MANURE_SETBACK_M` = water 30 m, well 30 m, house 90 m | Pass | `engine/manure-application.ts:636-640` — source-verified |
| `MANURE_SETBACK_FT` = 200 / 50 / 800 ft + 50-ft buffer | Pass | `engine/manure-application.ts:649-655` — source-verified |
| `manureSetbackMetres` applies calibrated classes | Pass | `:679-720` — high-quality 200 ft (or 50 ft mitigated), outstanding-Iowa 800 ft, ordinary base 30 m — source-verified |
| `manureSetbackCheck` evaluates water/well/house and returns breach + efficacy 0.5 | Pass | `:722-780`; unknown distances are not compliant in `apply_manure` (`registry/manure.ts:568-587`) — source-verified |
| `manureWinterSpreadAssessment` splits snow vs frozen windows | Pass | `MANURE_WINTER_RULES` (`:141-160`) and assessment (`:281-370`); liquid CFO > 500 AU only; `emergency_dnr_variance` only via persisted variance — source-verified |
| Caller-forged variance ignored | Pass | `manureVarianceActive` (`:183`) reads persisted state; `apply_manure` echoes `emergencyDnrVariance` in `ignoredArgs` (`registry/manure.ts:473-490`) — source-verified |
| Gate changes field nutrient state | Pass | breach/winter cuts `efficacyFactor` ×0.5 and `applyNutrients` writes the scaled soil application + organic matter (`registry/manure.ts:~700-730`) — source-verified |
| Gate is a hard prohibition | Fail (by design) | "Free will with fines": breach stays committable, records `manure_runoff`/`manure_window` violations (`registry/manure.ts:575-670`) — source-verified |
| "A real spread work order" | Fail | `apply_manure`/`applyFinishedCompost` are synchronous tool calls; no work order is created (matches `laborMachineryAndSpreadingCost: 'not_modeled'`) — source-verified |
| Spreader capacity gate | **Fail** | no spreader-capacity check anywhere on the manure path — **WD-06** (source-verified) |
| `manureStorageSafe` gates a spread | Pass | unsafe freeboard cuts efficacy 0.5 and records runoff (`registry/manure.ts:597-616`) — source-verified |
| `applyFinishedCompost` applies the same gates | Partial | does setback/winter gates, but derives `animalUnitCapacity` from storage alone (`manureStorageAnimalUnits`), not the full MMP authority (`engine/manure-storage.ts:1052-1068`) — source-verified |

## Complete trace

- **Public tool / action and exact schema:** `apply_manure` (`phase: '*'`, requires `herd_id`, `field_id`, `manure_kg`, `application_method`; optional calibrated setback/winter args, `hours_to_incorporation`); `manage_manure action=apply` (`windrowId`, `fieldId`, `phase: 'M/A/E'`); `issue_dnr_variance` (`phase: 'M/A/E'`).
- **Registration and availability predicate:** `manureToolEntries` (`tools/registry/manure.ts:842`) and `manureStorageToolEntries`; no availability predicate; the herd must exist and hold enough `manureKg`.
- **Handler:** `applyManure` (`tools/registry/manure.ts:217-820`); `applyFinishedCompost` (`engine/manure-storage.ts:979`).
- **Engine mutation:** `manureSetbackCheck`, `manureSetbackMetres`, `manureWinterSpreadAssessment`, `manureVarianceActive`, `isWithinProvisionalWinterManureBan`, `manureIncorporationTiming`, `calculateManureNutrients`, `applyNutrients`, `recordViolation`, `withOrganicMatter`.
- **Scheduler / Night caller:** synchronous application; no scheduler/WO. Night only runs the post-application compliance sweep (violation inspection lottery is in `inspectionLotteryNight`).
- **Persisted state and invariants:** `field.soil` (N/P/K/organic matter), `extendedSystems.compliance.manureApplicationRecords` (gross nutrients + `efficacyFactor`), `compliance.violations`; `assertManureApplicationRecords` enforces unit accounting (`state/manure-invariants.ts`).
- **Observation / alert:** `apply_manure` returns `warnings`, `efficacyFactor`, `applicationRules`, `ignoredArgs`; `get_observation.manureReadiness.applications` lists each record with `efficacyFactor`/`setbackBreach`; the resulting violations feed the inspection lottery and `manure_summary` alerts.
- **Ledger / NAV settlement:** no application labour/machinery cost; `applyFinishedCompost` delegates its per-acre amendment cost to `applySoilAmendment`, which posts it; soil N/P/K feed NAV via the soil-quality bucket.
- **Exact source symbols:** `manureSetbackCheck`, `manureSetbackMetres`, `MANURE_SETBACK_M`, `MANURE_SETBACK_FT`, `manureWinterSpreadAssessment`, `MANURE_WINTER_RULES`, `manureVarianceActive`, `applySoilAmendment`.
- **Evidence class:** source-verified.

## Status

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Outcome: partially verified
