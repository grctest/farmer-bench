# Stage 5 — Application gates and setbacks

**Evidence frame:** seed `1`, `standard` ruleset, default opening, 365-day horizon (recorded, not executed). All rows **source-verified**.

**Verdict:** **Pass** (the gates are live in both spread handlers and mutate field soil; direct-spread mass source caveat M-01 is tracked in stage 3).

## Public tool / action and exact schema

- `apply_manure` — `src/farmbench/tools/registry/manure.ts#manureToolEntries` order 19, domain `field_work`, phase `*`, generated schema. Handler reads `herdId|herd_id`, `fieldId|field_id`, `manureKg|manure_kg`, `acres`, `applicationMethod|application_method`, `hoursToIncorporation|hours_to_incorporation`, `waterClass|water_class`, `incorporatedWithin24hSameDate|...`, `permanentVegetatedBufferFt|...`, `snowCoverCm|...`, `groundFrozen|...`, `emergencyDnrVariance|...`, `animalUnitCapacity|...` (last five echoed as ignored where appropriate).
- `manage_manure action=apply` — `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` `:344-365`, closed schema (`windrowId`, `fieldId`), `M/A/E`.

## Registration and availability predicate

`apply_manure` is phase `*` and provider-visible (registry.ts:968, :1054); dispatcher reflection window still limits it to memory/clock/read tools, so night spreads are possible but reflection spreads are not. `manage_manure` is `M/A/E`. No `available` predicate gates either.

## Handler → engine mutation → persisted state

| Gate | Source symbol (exact) | Evidence |
|---|---|---|
| Setback constants | `src/farmbench/engine/manure-application.ts#MANURE_SETBACK_M` `:560-564` — water 30 m, well 30 m, house 90 m; `#MANURE_SETBACK_FT` `:573-579` — high-quality water 200 ft, mitigated 50 ft, Outstanding Iowa Water 800 ft, `feetToMetres 0.3048`. | source-verified |
| Calibrated metre resolution | `#manureSetbackMetres` `:603-629` — outstanding 800 ft; high-quality 200 ft or 50 ft when incorporated within 24 h same date or with ≥50 ft buffer; otherwise 30 m. | source-verified |
| Setback check | `#manureSetbackCheck` `:646-703` — `waterOk/wellOk/houseOk/breach`, `efficacyFactor: breach ? 0.5 : 1`, warnings. Unknown distances are treated as compliant by the pure helper; **both callers add an explicit unknown-distance penalty** (`manure.ts:577-589`, `manure-storage.ts:1052-1064`). | source-verified |
| Winter rule | `#MANURE_WINTER_RULES` `:140-158` (snow-covered days 296–32 with ≥10 cm, frozen days 338–32; liquid CFO >500 AU); `#manureWinterSpreadAssessment` `:204-280`; `#manureVarianceActive` `:182-192` requires persisted `emergency_dnr_variance` stamped to `issuedYearIndex` — caller boolean ignored and echoed (`manure.ts:478-483, :829`). | source-verified |
| Calendar fallback | `#isWithinProvisionalWinterManureBan` `:118-132` (days 296–365, 1–32) used when calibrated assessment is not applicable (`manure.ts:499-502`, `manure-storage.ts:1091-1093`), so solid stockpile compost is still gated in winter. | source-verified |
| Free-will enforcement | `manure.ts#applyManure` `:499-644` — winter/frozen/rain/setback/late-incorporation/unsafe-freeboard breaches each cut efficacy and `recordViolation(...)`; repeat runoff breaches add `community_complaint` (`:634-644`). `manure-storage.ts#applyFinishedCompost` `:1058-1097` mirrors setback/winter with `recordViolation`. | source-verified |
| Nutrient conversion | `#calculateManureNutrients` `:456-547` from `MANURE_PROFILE_BANDS`/`MANURE_PROFILES` `:37-97` (swine 50/35/30, beef 15/10/12, dairy 24/12/22, poultry 60/55/40) with volatility bands `:282-345`; `#validateManureProfile` `:348-384`, `#validateManureApplicationRecordUnits` `:387-430`. | source-verified |
| Field mutation | `manure.ts:702-710` `applyNutrients(field.soil, scaled.soilApplication)` + `withOrganicMatter`; `manure-storage.ts:1120-1130` the same for compost, using `fieldWeatherProfileForField` for local snow/frozen truth (`:1075-1082`). | source-verified |
| Persistence | `ManureApplicationRecord` (`state/manure-state.ts:59+`) appended in `compliance.manureApplicationRecords` with `efficacyFactor`, `setbackBreach` and `storageDrawn: true` (`manure.ts:653-680`); compost removes the windrow (`manure-storage.ts:1133-1142`). | source-verified |
| Caller-forged values | `manure.ts:325-338` ignores `animalUnitCapacity`; `:459-460` echoes `snowCoverCm`/`groundFrozen`; `:540-556` echoes caller setback fields when not stamped on the field; profile values are engine tables, not caller inputs. | source-verified |
| Invariants | `validateManureApplicationRecordUnits` throws on mass-balance/per-acre/efficacy failures (`manure.ts:681-701`); `assertStateInvariants` runs after the tick (`tick.ts:117`). | source-verified |

## Observation / alert

- `apply_manure` returns display-only `applicationRules` (`manure.ts:759-796`) projecting required setbacks, winter windows, `planRequired` from `manureManagementStatus`, gross/applied nutrient effects and `basis` labels; the tool never computes its own gate.
- `manureAlerts` and `observe.ts#manureReadinessObservation` expose MMP cadence, storage freeboard and windrow readiness with enabling tools (stages 1, 7).
- Violations persist in `extendedSystems.compliance.violations` and feed the Night inspection lottery (`finance/compliance-night.ts#inspectionLotteryNight`).

## Ledger / NAV settlement

- `apply_manure` posts no cash (description: "application labor, machinery, and cost are not modeled", `:846`); nutrient value changes soil state, which `scoring.ts#environmentalQualityBreakdown` prices via soil N/P/K buckets (`lat.md/scoring.md:29`).
- `applyFinishedCompost` charges the catalog soil-amendment cost through `applySoilAmendment` (4,200¢/acre) — posted once, idempotent per clock stamp (`soil-amendments.ts:251-263, :319-354`).

## "Resolved since prior audit" (historical)

- Prompt note "setbacks/winter gates live" confirmed at `manure.ts:499-611` and `manure-storage.ts:1052-1097`, including state-issued variance-only exemption. Prior audit stage 5 (historical `stages.md:11`) was Pass; current trace adds the explicit unknown-distance penalty in both callers.
