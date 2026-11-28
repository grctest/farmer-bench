# Findings and fixes — PHI, mycotoxin and residue penalties

Evidence tags: S = source-verified, R = runtime-probed, A = committed-artifact.

## Active findings

### F15-01 (High) — `phiViolated` is not a published helper [S]
`engine/crop-completion.ts:1698,1716` declares it as a local variable; it stamps `grade: 'sample'` at `:2230-2231` and persists the flag at `:2275`. No exported `crop-completion.ts#phiViolated` exists. The penalty itself is live; the defect is API/citation. Fix: export `phiViolationDays(workOrders, fieldId, clock)` and cite `:1698-1719,2230-2231,2275`.

### F15-03 (Medium) — traceability does not gate grain spot sales [S]
`food-safety.ts#traceabilityComplete` (`:310`) gates livestock/processed sales (`registry-livestock-sales.ts:599-601`, `value-added-processing.ts:426`) but is notice-only in grain observation (`observe-views.ts:678`); `markets-tool-sell-spot.ts` has no traceability/call to `lotConsumptionBlock` (`food-safety.ts:438`). Fix: add a `lotConsumptionBlock` check in `sell_spot` before settlement.

### F15-04 (Low) — residue failure is a hold/fine, not a price [S]
`run_residue_test` (`food-safety-residue-lab.ts:55`) persists outcomes via `residueTestOutcome` (`food-safety.ts:132`); failing lots are blocked and credited/fined (`registry-livestock-sales.ts:612-707`, `scoring.ts:324-328`) rather than repriced. Fix: disclose in `lat.md/compliance-trade.md` and echo the fine code in the sale result.

## Resolved / now-fixed
- **F15-02 (was Medium, hidden effective grade): FIXED.** `effectiveGradeForLot` (`drying.ts:803-831`) is the shared sale-grade gate used by `spotQuoteForLot` (`markets.ts:742`), `get_spot_quote` (`quotes.ts:109`) and observation's `spotQuoteCentsPerUnit` (`observe-views.ts:672-673`). Committed test asserts parity. [S+A]
- **"Sample grade / residue never touch settlement" seam: FALSE.** `GRADE_DISCOUNTS['sample']=0.15` is in the payable price (`market-sale-paths.ts:215`); runtime probe `qualityAdjustedPriceCents(10000,'sample')=8500`. [S+R]
- **`mycotoxinRiskIndex` is live** at `drying.ts:751` with callers in bin-entry, market-channels, logistics, observation and the sale gate. [S]
- **Caller-supplied grade/residue ignored** — `registry-livestock-sales.ts:365-380`. [S]

## Evidence boundary
No fresh 365-day `--seed 1` dispatcher probe; published reference lens uses seed 3 (`deltaCents: 28940, pass: true`). Helper numbers were executed via Node native TypeScript.
