# Stage 5 — Application gates and setbacks (`mmp`)

**Verdict: Partially functional.** Setbacks, winter bans, frozen/heavy-rain gates and freeboard are live in both spread handlers and mutate field soil with efficacy-scaled N/P/K. The advertised emergency DNR variance — the *sole* lawful winter-spread exemption for >500 AU liquid CFO manure — has no writer anywhere in `src/`, so the capability is dead (MMP-H1). An "insufficient spreader capacity" guard is also absent (MMP-L4). No runtime probe was performed.

**Evidence frame:** seed `1`, `standard`, default opening, 365-day horizon (recorded). All current statements **source-verified**.

## Evidence matrix

| Gate | Claim / source symbol | Evidence class |
|---|---|---|
| Exposed | `apply_manure` (`tools/registry/manure.ts:837-849`, order 19, phase `'*'`, domain `field_work`) with `applicationRules` display-only projection (`:759-796`); `manage_manure action:apply` (`tools/registry/manure-storage.ts:344-365`) | source-verified |
| Reachable | Field/herd ids validated; `manureKg` finite >0 and ≤ herd pool (`tools/registry/manure.ts:222-262`); acres ≤ field.acres (`:264-277`); application method enum (`:279-294`); windrow cured + field known (`manure-storage.ts:997-999`) | source-verified |
| Executed | `manureSetbackCheck` (`manure-application.ts:646-703`), `manureWinterSpreadAssessment` (`:204-280`), `manureVarianceActive` (`:182-192`), `calculateManureNutrients` (`:456-547`), `applyNutrients`/`withOrganicMatter` (`tools/registry/manure.ts:702-710`), replicated in `applyFinishedCompost` (`manure-storage.ts:1013-1130`) | source-verified |
| Effective | Setback breach → `efficacyFactor × 0.5` + `manure_runoff` violation; winter/frozen/heavy-rain/unsafe-freeboard each halve efficacy and record a violation (`tools/registry/manure.ts:503-633`); unknown setback distances are not treated as compliant (`:577-589`); ≥3 runoff breaches escalate to `community_complaint` (`:634-644`) | source-verified |
| Observable | `applicationRules.setbacks/winterSpread/planRequired/nutrientEffects` (`:759-796`); `manureWarnings`, `efficacyFactor`, `ignoredArgs` (`:813-830`); `get_manure_applications` and observation `setbackBreach`/`setbackWarnings` | source-verified |
| Settled | Application is a synchronous state mutation; compliance record `DrawnApplicationRecord` with gross nutrients + `efficacyFactor` (`:653-680`); mass debited once (`poolDraw`/`drawManureFromStorage:711-719`) | source-verified |
| Durable | `validateManureApplicationRecordUnits` throws on bad units (`:681-701`); `assertManureApplicationRecords` enforces nutrient algebra and unique ids (`state/manure-invariants.ts:27-125`) | source-verified |

## Gate constants (source-verified)

- `MANURE_SETBACK_M = { waterM: 30, wellM: 30, houseM: 90 }` (`manure-application.ts:560-564`).
- `MANURE_SETBACK_FT = { highQualityWaterFt: 200, outstandingIowaWaterFt: 800, mitigatedFt: 50, feetToMetres: 0.3048, minimumVegetatedBufferFt: 50 }` (`:573-579`); `manureSetbackMetres` (`:603-629`) selects 200/50/800 ft by `field.waterClass` and mitigation.
- `MANURE_WINTER_RULES`: snow-covered crop-year days 296–32 (min 10 cm snow), frozen-ground 338–32, applies to `thousand_gallons` nutrient basis above 500 AU, sole exemption `emergency_dnr_variance` (`:140-158`).
- `NITROGEN_VOLATILIZATION_FRACTION`: 0.05 immediate, 0.225 at 1–4 days, 0.4 surface broadcast (`:282-288`); `hours_to_incorporation` selects a calibrated band (`:493-499`).
- Caller-supplied `animalUnitCapacity`, `groundFrozen`, `snowCoverCm`, `emergencyDnrVariance`, `waterClass`, `permanentVegetatedBufferFt`, `incorporatedWithin24hSameDate` are echoed in `ignoredArgs` or read from persisted field/state (`tools/registry/manure.ts:325-396,453-556`).

## Complete trace

- **Public tool/action + exact schema.** `apply_manure`: no hand-written `inputSchema`; provider schema generated from handler keys by `fallbackInputSchema`/`fallbackArgKeysFor`. Its description declares `herd_id`, `field_id`, `manure_kg`, `application_method` required and the optional calibrated inputs (`tools/registry/manure.ts:845-847`), but `REQUIRED_TOOL_ARGS` has no `apply_manure` entry (`tools/registry.ts:491-608`) — MMP-M3.
- **Registration / availability predicate.** Order 19, phase `'*'`; provider-visible; `field_work` so dry-run admitted. `manage_manure action:apply` at order 19.1, phase `M/A/E`.
- **Handler.** `applyManure` validates ids/mass/acres/method, rejects malformed optional numerics/booleans before mutation, derives `animalUnitCapacity` from `manureManagementStatus`, computes nutrients from persisted herd species and catalog profiles, then applies each gate as an efficacy multiplier and violation record, writes scaled nutrients to `field.soil`, debits both pools, appends the record and publishes the `applicationRules` projection (`:215-832`). `applyFinishedCompost` mirrors the setback/winter logic with field-local weather and feedstock species (`manure-storage.ts:1013-1130`).
- **Scheduler / Night.** No work order; Night's role is compost curing and storage fill (`finance-system.ts:186`). There is no `create_manure_spread_work_order` and no spreader-capacity gate (`registry-work-orders.ts` mentions `spreaderId` only in the fertilizer path at `:1567-1573`) — MMP-L4.
- **Persisted state / invariants.** `ManureApplicationRecord` (`state/manure-state.ts:52-80`) with `efficacyFactor`, `setbackBreach`, `setbackWarnings`; invariant algebra checks `appliedNitrogenLb = yearOneAvailable − volatilized` and per-acre identities (`state/manure-invariants.ts:77-123`).
- **Observation / alert.** Violations enter the inspection lottery via `complianceRequirements` `inspection:<kind>` rows (`compliance.ts:960-970`); `recordViolation` prices are `manure_window` 10,000¢, `manure_frozen` 7,500¢, `manure_runoff` 5,000¢ (`compliance.ts:824-826`).
- **Ledger / NAV.** No direct cash charge in `apply_manure` ("application labor, machinery, and cost are not modeled", disclosed at `:819`); compost application charges once through `applySoilAmendment` (`soil-amendments.ts:319-354`).

## Findings on this stage

- **MMP-H1 (High):** `manureVarianceActive` reads `extendedSystems.manureVariances`, but a repository-wide search finds **no writer** — only type declarations (`:166-173`, `manure-storage.ts:54,80-86`), two readers (`manure.ts:483-486`, `manure-storage.ts:1072`), and an invariant (`invariants-extra.ts:2983-3004`). No `file_report` branch, tool, scenario or Night path issues the variance. The advertised sole exemption from the winter ban is therefore unreachable in a 365-day run.
- **MMP-L4 (Low):** the stage-8 "insufficient spreader capacity" rejection has no live guard; the absence is honestly disclosed in the tool description, so it is documented drift rather than hidden state.
- **MMP-L8 (Low):** caller `waterClass` / `permanentVegetatedBufferFt` are echoed in `ignoredArgs` only when the field lacks a persisted stamp; when stamped, a differing caller value is silently discarded (`tools/registry/manure.ts:374,540-556`), a localized ignored-argument policy gap.
- **MMP-M3 (Medium, schema):** `apply_manure` has no declared required arguments at the dispatcher boundary; an empty call reaches the handler and returns `UNKNOWN_FIELD` instead of a named-path `VALIDATION_ERROR` — see [MMP-M3](findings-and-fixes.md#mmp-m3-medium-apply_manure-exported-schema-declares-no-required-arguments).
