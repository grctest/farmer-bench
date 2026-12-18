# Stage 5 — Application gates and setbacks (`pit`)

All statements **source-verified**; no runtime probe. H-01 is carried here and in stage 8.

## Evidence matrix

| Gate | Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|---|
| Exposed | `apply_manure` (every phase, `domain:'field_work'`) and `manage_manure action=apply`; `get_manure_applications` read. | `tools/registry/manure.ts#manureToolEntries` `:837-849`; `tools/registry/manure-storage.ts:344-365`. | source-verified | Pass |
| Reachable | Herd/field ids, whole positive `manure_kg` ≤ herd pool, `acres ≤ field.acres`, validated application method; caller `animal_unit_capacity`, `water_class`, `snow_cover_cm`, `ground_frozen`, `emergency_dnr_variance` are ignored/echoed. | `manure.ts#applyManure` `:216-425`, `:453-495`, `:540-576`. | source-verified | Pass |
| Executed / state effect | `calculateManureNutrients` from `MANURE_PROFILE_BANDS`/`MANURE_PROFILES`; efficacy-scaled `applyNutrients` mutates field soil and organic matter; a dated compliance record is retained. | `manure-application.ts#calculateManureNutrients` `:456-547`; `manure.ts:648-710`, `:799-811`; `soil.ts#applyNutrients`, `#withOrganicMatter`. | source-verified | Pass |
| Setbacks | `MANURE_SETBACK_M` water 30 m, well 30 m, house 90 m; calibrated feet 200/50/800 (`MANURE_SETBACK_FT`); `manureSetbackCheck` returns breach + 0.5 efficacy. | `manure-application.ts:560-564`, `:573-579`, `#manureSetbackMetres` `:603-629`, `#manureSetbackCheck` `:646-703`. | source-verified | Pass |
| Winter gate | `manureWinterSpreadAssessment` splits snow-covered (296–32) and frozen-ground (338–32), liquid CFO >500 AU only; provisional calendar ban as fallback; field/soil weather-derived inputs. | `manure-application.ts#manureWinterSpreadAssessment` `:204-280`, `#isWithinProvisionalWinterManureBan` `:118-132`; `manure.ts:462-515`; `manure-storage.ts:1072-1097`. | source-verified | Pass |
| Variance exemption | `manureVarianceActive` reads `extendedSystems.manureVariances` for a current-year `emergency_dnr_variance`; **no engine, tool or scenario writes that seam**, so the sole documented exemption is unreachable in-run. | `manure-application.ts#manureVarianceActive` `:182-192`; `manure-storage.ts:54,85`; no assignment found (`grep` across `src/`). | source-verified | **Fail (H-01)** |
| Forged nutrient value | Profile id/units from state + catalog; caller nutrition values are not read; `validateManureProfile`/`validateManureApplicationRecordUnits` and the record invariant reject inconsistencies. | `manure.ts:418-447`, `:681-701`; `manure-application.ts#validateManureProfile` `:348-384`, `#validateManureApplicationRecordUnits` `:387-430`; `manure-invariants.ts#assertManureApplicationRecords` `:27-125`. | source-verified | Pass |
| Freeboard coupling | `manureStorageSafe` consulted from stored levels in both spread paths; unsafe store cuts efficacy and records `manure_runoff`. | `manure-storage.ts:1197-1213`; `manure.ts:615-633`; `waste-system.ts#manureStorageSafe` `:450-466`. | source-verified | Pass |

## Complete trace

- **Public tool / exact schema.** `apply_manure`: generated closed schema admits `herdId/herd_id`, `fieldId/field_id`, `manureKg/manure_kg`, `acres`, `applicationMethod/application_method`, `hoursToIncorporation/hours_to_incorporation`, `waterClass/water_class`, `incorporatedWithin24hSameDate/...`, `permanentVegetatedBufferFt/...`, `snowCoverCm/...`, `groundFrozen/...`, `animalUnitCapacity/...` (ignored), `emergencyDnrVariance/...` (ignored) per `tools/input-schema-fallbacks.json` (`apply_manure` row). `manage_manure action=apply` requires `[windrowId, fieldId]` (schema stage 1). **source-verified.**
- **Registration / availability predicate.** `apply_manure` has no prerequisite and `phase:'*'`; dispatcher still blocks mutation calls in non-interactive Night (`dispatcher.ts:1243-1262`). `manage_manure` is M/A/E. **source-verified.**
- **Handler.** `applyManure` (`:216-832`) validates ids/amount/method, computes `calculation`, stack-cut efficacy for winter/frozen/rain/setback/incorporation/freeboard (each records a specific violation), builds an invariant-clean **gross** record with `efficacyFactor` explicit, scales nutrients once for soil, draws mass synchronously from herd pool and storage, and publishes display-only `applicationRules`. `applyFinishedCompost` (`:985-1153`) reuses the same setback/winter/variance helpers but computes nutrients from the windrow's feedstock species and `finishedKg`, applying an efficacy-scaled `soilApplication` after the paid amendment. **source-verified.**
- **Engine mutation.** `applyNutrients(candidate.soil, scaledSoil)` (`manure.ts:706-709`; `manure-storage.ts:1120-1130`); `withOrganicMatter` at `manure.ts:706-709`; `recordViolation` writes `extendedSystems.compliance.violations` for the inspection lottery. **source-verified.**
- **Scheduler / Night caller.** Gates are synchronous at apply time; winter weather at tool time uses `dailyWeather(seed, day)` for `apply_manure` and `weatherForField` for compost. Night only consumes the retained record via `appliedTodayKg` (already-drawn records skipped). **source-verified.**
- **Persisted state / invariants.** `manureApplicationRecords[]` with unit identities checked at record creation and by `state/manure-invariants.ts#assertManureApplicationRecords` (date consistency, per-acre identities, efficacy range). **source-verified.**
- **Observation / alert.** `buildObservation` reports per-application `efficacyFactor`, `setbackBreach`, `setbackWarnings` (`observe.ts:3928-3949`); `applicationRules` exposes required setbacks/windows/plan status; violations surface through inspection notices. **source-verified.**
- **Ledger / NAV settlement.** No direct manure application cash price; compost path posts the paid soil-amendment charge (`soil-amendments.ts:319-368`); `apply_manure` reports `laborMachineryAndSpreadingCost:'not_modeled'` honestly. **source-verified.**

## Verdict

**Partial.** Setbacks, winter bans, forged-value rejection and state mutation all pass. The one documented *recovery/exemption* — a state-issued emergency DNR variance — has no writer, so its advertised effect cannot occur in a 365-day agent run (H-01, High). This does not block the free-will-with-fines core loop.

## Observation (not ranked as a separate finding)

When a field has both an unknown setback distance and a breaching known distance, both paths multiply efficacy by 0.5 and each record a `manure_runoff` violation (`manure.ts:577-598`; `manure-storage.ts:1052-1071`), yielding a 0.25 factor and two violations. The code comments show this is deliberate conservative stacking of independent violations, not state corruption; it is disclosed here rather than reported as a defect. **source-verified.**

## Resolved since prior audit

The prior stage-5 row reported setbacks/winter gates live; that remains true. The prior report did not examine variance writability. **historical** lead only; H-01 is a new current-source finding.
