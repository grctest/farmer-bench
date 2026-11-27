# Stage 8 — Products and quality grading (milk)

**Verdict: Mostly functional.** Wood curve, Class III/component pricing and calibrated SCC bands are live; a legacy SCC factor coexists. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Class III 1750–1950¢/cwt, protein 3.1% @210¢, butterfat 3.8% @245¢ | `src/farmbench/engine/calibrated-livestock.ts:138-142`; adjustments `calibrated-livestock.ts:173-197` | source-verified |
| SCC +40¢/cwt ≤100k, −75¢/cwt 350–500k, reject ≥750k or positive screen | `calibrated-livestock.ts:143-148`, `:204-238` | source-verified |
| `milkSettlementMultiplier` applies components+SCC once | `src/farmbench/engine/dairy-operations.ts:614-657` | source-verified |
| Legacy `milkSccDiscountFactor` uses 200/400/1000k bands | `dairy-operations.ts:568-574`; caller `livestock-depth.ts:342` | source-verified |
| `milkAndBlock` blocks before grading | `dairy-operations.ts:461-515` | source-verified |

## Full trace

- **Public tool / exact schema.** Milk collect/settle tools; components and SCC read from persisted cow/tank state, not caller labels.
- **Handler / engine mutation.** `milkSettlementMultiplier` clamps component multiplier [0.7,1.25] and SCC discount, rejects on 750k/screen; `milkSettlementValueCents` books the lot.
- **Night caller.** Night collect and tank evaluation.
- **State + invariants.** `herd.scc`, `tankTempC`, `fatPct`, `proteinPct`, lot grade; bounded values.
- **Observation / alert.** Grade and block reasons published; specific rejection codes.
- **Ledger / NAV.** Graded cash posted once; dumped milk booked as loss.
- **Exact source symbols.** `milkSettlementMultiplier` `dairy-operations.ts:614`; `sccPriceAdjustmentCentsPerCwt` `calibrated-livestock.ts:204`; `milkSccDiscountFactor` `dairy-operations.ts:568`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Temperature/withdrawal reasons block sale before grading (`milkAndBlock` runs first). Pass.
- **DC-02 (Medium):** two SCC tables disagree at the readout path; settlement uses the calibrated one, but `milkSccDiscountFactor` in `livestock-depth.ts` publishes different bands — consolidate.
- "42¢/lb milk, ~25 product units/day" are catalog-derived; no literal 42 constant at settlement — figure drift (DC-06, Low).
