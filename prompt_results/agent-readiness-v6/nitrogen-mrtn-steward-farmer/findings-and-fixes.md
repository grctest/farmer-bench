# Findings and fixes — nitrogen-MRTN steward farmer

Severity-ranked findings re-derived from current source at commit `b22a8a34`. Each fix names the owning symbol and carries a positive and negative regression.

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). All evidence below is **source-verified**; no runtime probe was run.

| ID | Severity | Status | Title | Primary evidence |
|---|---|---|---|---|
| V29-01 | Medium | STILL OPEN | Advertised nitrate-credit decay has no production caller | `nutrient-timing.ts#nitrateCreditDecay:126` (definition only) |
| V29-02 | Low (was Medium) | SUBSTANTIALLY FIXED | MRTN read tool still does not emit builder's final credited rate, but now discloses credits | `observe.ts#get_corn_mrtn_n_rate_band:769-823`; `nutrient-recommendations.ts#authoritativeCreditedNRecommendation:454-472` |
| V29-03 | Low | STILL OPEN | Credit-band constants are dead metadata | `nutrient-recommendations.ts:177,214` |

## V29-01 — Advertised nitrate-credit decay has no production caller (Medium, STILL OPEN)

**Evidence class:** source-verified.

`nitrateCreditDecay` is exported at `nutrient-timing.ts:126`; a whole-tree symbol search finds no caller outside its definition. `wetSpringRetentionFromHistory` (`nutrient-timing.ts:88`) is applied through recommendations and `soilTestNitrateCredit` is read by the read tool and work-order builder, but no path invokes decay.

**Fix:** Call `nitrateCreditDecay` from `authoritativeCreditedNRecommendation` using the persisted soil-test date and clock day, or delete the helper and its prose claim if decay is intentionally out of scope.

**Positive regression:** Two identical fields with nitrate tests 30 days apart: the older credit is smaller and the credited rate rises accordingly.

**Negative regression:** A grep finds at least one production caller of `nitrateCreditDecay` outside `nutrient-timing.ts`.

## V29-02 — MRTN read tool does not emit the builder's final credited rate (Low, SUBSTANTIALLY FIXED)

**Evidence class:** source-verified.

`observe.ts#get_corn_mrtn_n_rate_band` (`:654-826`) now computes `adjustedMinimumRateLbNPerAcre`/`adjustedMaximumRateLbNPerAcre` by subtracting `nitrateCreditLbAc` (`:769-776,785-786`), returns `nitrateCredit`, `nitrogenCredits` (residue/manure/OM detail), `adjustmentsApplied` and a `limitation` string, and sets `appliedToBand:false` / `evidenceStatus:'provisional'` for unmodelled credits (`:810-823`). The work-order builder still uses `authoritativeCreditedNRecommendation` (`registry-work-orders.ts:1113`) → `cornNitrogenRecommendation` (`nutrient-recommendations.ts:549`) which nets alfalfa, manure, OM, nitrate, rye immobilization and reports the embedded soybean credit. The residual gap is naming/parity only: the read tool does not return the builder's exact `rateLbNPerAcre`/`creditKinds`, but it no longer silently misleads.

**Fix (residual):** Include the builder's `rateLbNPerAcre`, `appliedCreditLbNPerAcre` and `creditKinds` in the read payload, or alias the output `provisionalBandOnly` and keep the disclosure.

**Positive regression:** Corn-after-soybean with recorded credits: tool output states the applied credits and the builder's rate agree or the output is explicitly labelled provisional.

**Negative regression:** Feeding the tool's band straight into `fertilise_field` must not post a rate above the builder's credited recommendation.

## V29-03 — Credit-band constants are dead metadata (Low, STILL OPEN)

**Evidence class:** source-verified.

`SOYBEAN_NITROGEN_CREDIT_BAND` (`:177`) and `ALFALFA_NITROGEN_CREDIT_BANDS` (`:214`) have no production caller; the live path uses point constants `SOYBEAN_NITROGEN_CREDIT_LB_AC` (`:174`) and `ALFALFA_NITROGEN_CREDIT_LB_AC` (`:204`) via `rotationNitrogenCredits`/`cornNitrogenRecommendation`.

**Fix:** Consume the bands in `cornNitrogenRecommendation` to bound the point credits, or delete them and update the prose that cites them.

**Positive regression:** A band lookup and the credited-rate breakdown agree on the applicable soybean/alfalfa credit range.

**Negative regression:** An out-of-band alfalfa stand quality is clamped to the published band.
