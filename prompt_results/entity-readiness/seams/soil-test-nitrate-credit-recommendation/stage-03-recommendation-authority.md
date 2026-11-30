# Stage 3 — Recommendation authority

Verifies the authoritative N recommendation consumes the same credit, never a separate invented value.

| Claim | Evidence | Class |
|---|---|---|
| Authoritative helper exists | `engine/nutrient-recommendations.ts#authoritativeCreditedNRecommendation:454-472` returns `rateLbNPerAcre`, `creditLbNPerAcre`, `appliedCreditLbNPerAcre` | source-verified |
| Credit is a caller parameter | `#cornNitrogenRecommendation:549-571` declares `soilNitrateLbNPerAcre?: number`; `:597` defaults it to `0` and `:603` includes it in `creditLbNPerAcre` | source-verified |
| Only production caller omits it | `tools/registry-work-orders.ts:1113-1115` calls with `{ previousCropId: 'corn' }` only — STN-01 | source-verified |
| Caller is a warning path | `:1108-1121` gates on corn-on-corn and pushes `corn_on_corn_underfed` warning; no order-rate mutation | source-verified |
| Advisory rate band does use the credit | `tools/registry/observe.ts:750-759` passes `nitrateCreditLbAc` into `get_corn_mrtn_n_rate_band` with `adjustmentsApplied: ['soil_test_nitrate']` | source-verified |
| Design confirms advisory status | `lat.md/precision-agronomy.md#Soil testing` states no `fertilise_field` path reads the test record directly | committed-artifact |

**Trace:** `soilTestNitrateCredit` (state) ⇢ **not connected** ⇢ `authoritativeCreditedNRecommendation({previousCropId})` → warning text only. The advisory band (`observe.ts`) is the sole consumer of the measured credit.
**Verdict:** **FAIL — STN-01.** The two authorities are disjoint: the measured credit reaches an advisory band, while the "authoritative" helper computes a rate from rotation/manure/OM inputs with nitrate defaulting to zero.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **recommendation authority**, the current source is partially functional: `engine/soil.ts#createSoilTestRecord`, `engine/strip-trials.ts#stripTrialAlerts/#stripTrialYearReady`, `engine/crop-zones.ts#zoneStandPlanterParity`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`. The open item on this stage is CLN-01 (Overdraft distress fee compounds nightly) SM-03 (Advertised NAV delta does not match `computeNav`). No runtime provider or full test suite was run.
