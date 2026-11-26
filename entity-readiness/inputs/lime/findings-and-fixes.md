# Findings and fixes — `lime`

Severity-ranked from current `src/`. No Critical finding. Runtime not re-probed.

| Sev | ID | Finding |
|---|---|---|
| Medium | F-01 | Incorporation "full credit" is ~50% of a full application in source |
| Medium | F-02 | No state-derived lime requirement gate; caller rate bounded only by ≤10 t/ac |
| Low | F-03 | Catalog `t` unit conversion explicitly unresolved |
| Low | F-04 | Purchase is prepaid with next-morning delivery, not surfaced in application rejection |
| Low | F-05 | Three-season payback cannot mature within the 365-day horizon; no lime counterfactual |

## F-01 (Medium) — Incorporation credit overstated

**Evidence.** `crop-operations.ts:432-441` applies `max(0.05, rate*0.3)` when surface-applied; `crop-operations.ts:1433-1447` adds only `0.2*(6.8-pH)` on tillage, while a fully incorporated `applyLime` would apply `min(1, rate/2)*0.3`. The tool description ("tillage incorporation pass takes full credit") is not honored.

**Exact fix.** Make the tillage pass apply the remaining `min(1, rate/2)*0.3 - 0.3*min(1, rate*0.3/2)` shift, or correct the description to "partial credit"; store the original rate on `field.lime` so the remainder is computable.

**Regression — positive.** Surface-apply 2 t/ac then till and assert pH equals a single fully incorporated 2 t/ac application.

**Regression — negative.** Surface-apply without tillage and assert pH stays at the 30% credit level and status remains `applied_pending_incorporation`.

## F-02 (Medium) — No authoritative lime requirement

**Evidence.** `registry-work-order-lime.ts:52-60` validates only rate range; no soil-test-derived lime requirement blocks a needless application. `phQualityFactor` already returns 1 inside [6,7].

**Exact fix.** Add a `LIME_NOT_NEEDED` advisory/rejection sourced from `field.soil.ph` and a published target-pH band, with `enablingTool: 'soil_test'`.

**Regression — positive.** Apply lime to pH 5.2 soil and assert the order books.

**Regression — negative.** Apply lime to pH 6.5 soil and assert a `LIME_NOT_NEEDED` notice and no pH change.

## F-03 (Low) — Unresolved ton unit

**Evidence.** `soil_amendment.json:15` notes "The source writes t; its intended ton conversion is unresolved." The engine consumes `t` literally (`crop-operations.ts:401-403`).

**Exact fix.** Resolve the catalog note to a declared unit (t = metric tonne or short ton) and apply it consistently in `applyLimeWorkOrder` and price.

**Regression — positive.** A 1 t order debits exactly the catalog 3,500¢ and consumes 1 inventory unit.

**Regression — negative.** A unit mismatch (`lb`) is rejected with `VALIDATION_ERROR`.

## F-04 (Low) — Prepaid purchase vs delivery lead

**Evidence.** `input-market.ts:800-812` debits at order; inventory arrives next morning via `deliverDueInputOrders:912`.

**Exact fix.** Include ETA in same-day `apply_lime` rejection with `enablingTool: 'get_input_market'`.

**Regression — positive.** Same-day application returns `INSUFFICIENT_INVENTORY` with ETA hint.

**Regression — negative.** After delivery tick the application succeeds.

## F-05 (Low) — Horizon and no counterfactual

**Evidence.** `soil-grading.ts:347-380` discloses `PAYBACK_BEYOND_HORIZON`; no lime lens in the reference artifact.

**Exact fix.** Add a paired careful/control lime lens and a within-horizon lime response scenario.

**Regression — positive.** A fixed-seed lens shows lime value on acidic soil within 365 days.

**Regression — negative.** Over-liming lens shows no quality gain and a real cost.
