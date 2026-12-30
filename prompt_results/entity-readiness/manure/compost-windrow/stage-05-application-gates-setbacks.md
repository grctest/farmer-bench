# Stage 5 — Application gates and setbacks

_Evidence as of 2026-12-29. Seed `compost-windrow-audit-2026`, ruleset `standard`, standard opening (60 layers, Home Place 40 ac), horizon 365 days. Source-only; no runtime probe._

## Verdict

**Partially functional.** `applyFinishedCompost` runs the shared setback and winter authorities and really changes `field.soil` N/P/K; nothing is a report-only advisory. But (a) the winter gate's animal-unit basis is storage-only, so it disagrees with `apply_manure` (CW-05), and (b) there is no spread work order or spreader-capacity gate — the application is a synchronous mutation (CW-09).

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| `MANURE_SETBACK_M` water 30 / well 30 / house 90 | Pass | `manure-application.ts:636-640`; consumed by `manureSetbackCheck` (`:722-781`) — source-verified |
| Feet table 200 / 50 / 800 ft | Pass | `MANURE_SETBACK_FT` (`manure-application.ts:649-655`); `manureSetbackMetres` applies 800 ft outstanding, 200 ft high-quality (50 ft mitigated), 30 m ordinary (`:679-706`) — source-verified |
| Setback breach gates the spread | Pass | `applyFinishedCompost` passes distances/waterClass into `manureSetbackCheck` and multiplies efficacy by `0.5` on breach, recording `manure_runoff` (`manure-storage.ts:1007-1065`) — source-verified (free-will-with-fines, as documented) |
| Unknown distances fail safe | Pass | missing distances → efficacy × 0.5 + `manure_runoff` violation (`manure-storage.ts:1047-1058`) — source-verified |
| `manureWinterSpreadAssessment` uses live weather | Pass | `weatherForField` with the field profile feeds `snowCoverCm` / `groundFrozen` (`manure-storage.ts:1068-1081`); `manureWinterSpreadAssessment` (`manure-application.ts:281`) — source-verified |
| Winter ban is enforced on the spread | Pass | prohibited → efficacy × 0.5 + `manure_window` violation; only a state-issued variance (`manureVarianceActive`) lifts it (`manure-storage.ts:1084-1089`, `manure-application.ts:183`) — source-verified |
| Winter gate uses the same AU authority as `apply_manure` | Fail | `applyFinishedCompost` passes `animalUnitCapacity: manureStorageAnimalUnits(state)` (`manure-storage.ts:1080`); `apply_manure` passes `manureManagementStatus(state, catalog).animalUnitCapacity` (`tools/registry/manure.ts:271-275`) — **CW-05** (source-verified) |
| Application changes field nutrient state | Pass | `applyNutrients(candidate.soil, scaledSoil)` (`manure-storage.ts:1115-1123`) — source-verified |
| Application window honored | Pass | `applySoilAmendment` refuses `OUT_OF_WINDOW` in flowering/grain_fill/mature (`soil-amendments.ts:100-108`, `:230-232`) — source-verified |
| No caller-forged nutrient value | Pass | `manage_manure` schema is closed (`additionalProperties: false`) and has no nutrient/N/P/K argument; nutrient math derives from `feedstockSpeciesId` and `finishedKg` — source-verified |
| Real spread work order | Fail | `applyFinishedCompost` mutates synchronously; no scheduler order is created and no machine/implement capacity is checked — **CW-09** (source-verified) |
| Spreader capacity gate | Fail | no `capacityResources` or spreader check in `applyFinishedCompost`; `apply_manure` itself declares `laborMachineryAndSpreadingCost: 'not_modeled'` (`tools/registry/manure.ts:710`) — **CW-09** (source-verified) |

## Complete trace

- **Public tool / action and exact schema:** `manage_manure action=apply` requires `windrowId, fieldId` (`registry/manure-storage.ts:175-178`).
- **Registration and availability predicate:** `manage_manure` phase `M/A/E`, no state predicate; cured-windrow precondition enforced in `applyFinishedCompost` (`NOT_READY`).
- **Handler:** `manureStorageToolEntries` → `apply` (`registry/manure-storage.ts:361-380`).
- **Engine mutation:** `applyFinishedCompost` (`manure-storage.ts:979-1145`) — `applySoilAmendment` charge/record, setback check, unknown-distance fail-safe, winter assessment against field-local weather, `calculateManureNutrients`, `applyNutrients`, windrow removal.
- **Scheduler / Night caller:** none (synchronous); the only Night dependency is `advanceManureStorageNight` marking `cured` before apply is allowed.
- **Persisted state and invariants:** `field.soil.n`, `field.soil.p`, `field.soil.k`; `field.amendments[]` record; `compliance.violations[]` (`manure_runoff`, `manure_window`); windrow removed; `massLedger` unchanged.
- **Observation / alert:** `get_observation` field soil; `manureReadiness.windrows`; `amendmentAlerts` on expiry/over-application; `manureAlerts` after apply.
- **Ledger / NAV settlement:** `applySoilAmendment` posts `fertilizer` debit and `cash` (or `inventory`) credit (`soil-amendments.ts:301-330`); cure labour posted earlier; amendment uptake/water/N credit reaches NAV through `amendmentUptakeFactor`, `amendmentWaterFactor`, `amendmentNitrogenCredit` (`soil-amendments.ts:479-520`).
- **Exact source symbols:** `manureSetbackCheck`, `MANURE_SETBACK_M`, `MANURE_SETBACK_FT`, `manureSetbackMetres`, `manureWinterSpreadAssessment`, `manureVarianceActive`, `applySoilAmendment`, `applyNutrients`, `manureStorageAnimalUnits`.
- **Evidence class:** source-verified; committed test `tests/unit/manure-fixes-gates.test.ts` "finished compost uses its feedstock species and honours a setback breach" (not executed here).

## Findings referenced

- **CW-05 [Medium]** — storage-only AU basis for the compost winter gate.
- **CW-09 [Medium]** — no spread work order or spreader-capacity gate.

## What would change the verdict

Passing the full MMP `animalUnitCapacity` into `manureWinterSpreadAssessment` and gating the spread through a spaced work order (or at least a `capacityResources` spreader check) would make Stage 5 **Fully functional (source)**.
