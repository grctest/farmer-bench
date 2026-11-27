# Findings and fixes — PHI, mycotoxin and residue penalties

All findings are **source-verified**; no runtime probe was run.

## F15-01 (High) — `phiViolated` is not a published helper
`phiViolated` is a local variable at `src/farmbench/engine/crop-completion.ts:1698-1719`; it stamps `grade: 'sample'` at `:2230-2231` and persists the flag at `:2275`. No exported `crop-completion.ts#phiViolated` symbol exists. **Fix:** cite the line ranges and, if a helper is wanted, export `phiViolationDays(workOrders, fieldId, clock)`.

## F15-02 (Medium) — Effective sale grade is hidden
`mycotoxinRiskIndex` is live (`drying.ts:751`; `bin-entry.ts:149`; `sell-spot tool:501-518`), but `sell_spot` overrides grade internally (`:551-553`) while observation reports only `sampleGradeSuspected` (`observe-views.ts:665-666`). **Fix:** publish `effectivePayableGrade` from the same branch.

## F15-03 (Medium) — Traceability gate does not cover grain spot sales
`traceabilityComplete` gates livestock/processed sales (`registry-livestock-sales.ts:598-600`; `value-added-processing.ts:426`) and is notice-only on grain rows (`observe-views.ts:677-678`); `sell_spot` has no traceability gate. **Fix:** call `lotConsumptionBlock` in `sell_spot` before settlement.

## F15-04 (Low) — Residue failure is a hold/fine, not a price
`run_residue_test` (`food-safety-residue-lab.ts:54,142`) persists outcomes; failing lots are blocked (`food-safety.ts:484-488`) and credited/written down in NAV (`scoring.ts:324-328`) rather than repriced. **Fix:** disclose this in `lat.md/compliance-trade.md` and the sale response.

## Accepted / not defects
- `GRADE_DISCOUNTS` is consumed by settlement (`market-sale-paths.ts:215`), so sample-grade penalties are real money.
- Caller-supplied grade/residue values are ignored (`registry-livestock-sales.ts:365-380`).
