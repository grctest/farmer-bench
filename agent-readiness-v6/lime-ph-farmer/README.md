# Lime and pH farmer — agent readiness v6

**Overall verdict: Partially functional**

This is a current-source snapshot, not a runtime benchmark result. Technical support and economic viability are reported separately; no provider, test suite, script, runtime probe, or CLI command was executed.

## Technical support (source-verified)

Source-verified: `get_field_status`, `get_soil_report`/`get_soil_status`, `get_nutrient_status`, `soil_test`, `recommend_lime`, `variable_rate_apply`, `order_input` and `apply_lime` are registered and reach real handlers. `soil_test` charges a composite fee, seeds results with a 1–3 business-day turnaround and gates nitrate credit on availability; `recommend_lime` publishes per-zone rates; `variable_rate_apply` returns `UNSUPPORTED_PRODUCT` with a `redirect: ['apply_lime']` for lime; `apply_lime` books a priced work order that reserves lime inventory, applies `applyLime` and writes `field.lime` status; `phQualityFactor` and `nutrientSufficiency` reach `createAgronomySystem` and settlement through separate channels. Two material gaps remain: the three-season lime-staleness window cannot elapse within a 365-day horizon, and omitting `spreaderId` bypasses the lime-capable spreader gate while still granting full pH credit. Technical support is partial.

## Economic viability (not verifiable from source)

Not verifiable from source. No fixed-seed 365-day persona run was executed. Soil-test, lime purchase, spreader/machine/operator, fuel/wear and queued-order costs against yield and `get_field_budget` (an agent-authored plan figure) were traced but not measured. A full staleness cycle would need up to three seasons and cannot be observed in the persona horizon.

## Scope

The pH-correction persona: soil testing, stale-aware lime, variable-rate recommendation, priced application, sufficiency gains, cost control and profit over a 365-day horizon. Nitrogen rates, pest control, irrigation and marketing are out of scope except where a pH decision directly changes them. No seed, ruleset or opening scenario was executed.

## Method and evidence labels

Prompt read in full; non-test design and implementation-map docs plus README/CHANGELOG read; traced registry assembly, schema export/validation, dispatcher gating, handlers, work-order booking/activation, Night soil passes, observation, settlement, scoring and invariants. Searched callers of every named helper. Prior reports consulted only after current-source analysis. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed** claim.

## Severity counts

Critical 0; High 1; Medium 1; Low 0. Re-check live source because a concurrent A1–A16 remediation wave may have closed a mapped item.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Testing | [stage-2-testing.md](stage-2-testing.md) | Partially functional |
| 3 | Recommendation | [stage-3-recommendation.md](stage-3-recommendation.md) | Partially functional |
| 4 | Application | [stage-4-application.md](stage-4-application.md) | Partially functional |
| 5 | Sufficiency | [stage-5-sufficiency.md](stage-5-sufficiency.md) | Partially functional |
| 6 | Cost control | [stage-6-cost-control.md](stage-6-cost-control.md) | Not verifiable |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Top open issues

- **H-58-1 (High):** `LIME_STALE_SEASONS = 3` (`LIME_STALE_DAYS = 1095`) exceeds the 365-day horizon, so the advertised stale-aware edge cannot be exercised within one persona run.
- **M-58-2 (Medium):** `createLimeWorkOrder` grants full pH credit when `spreaderId` is omitted (line 118–120/178–187), bypassing the lime-capable spreader check that is enforced when an id is supplied.

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked table and [verification.md](verification.md) for the read list and caveats.
