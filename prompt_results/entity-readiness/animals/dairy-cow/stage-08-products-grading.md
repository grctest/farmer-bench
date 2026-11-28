# Stage 8 — Products and quality grading (milk)

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Findings DC-02 (SCC), DC-06 (price literals).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Wood curve output; 305-d and RHA arithmetic | `engine/calibrated-livestock.ts` (`woodLactationYieldLbPerDay`) | source-verified |
| Class III 1750–1950¢/cwt, protein 3.1% @210¢/lb, butterfat 3.8% @245¢/lb | `calibrated-livestock.ts:138-148`, `engine/dairy-operations.ts` | source-verified |
| `milkSccDiscountFactor` 200/400/1000 vs settlement 100/350–500/750 | `dairy-operations.ts:568-574` vs `calibrated-livestock.ts:204-238` | source-verified |
| Premium/standard/utility grades persisted on lot | `engine/markets.ts`, `dairy-operations.ts` | source-verified |
| Temperature/withdrawal block sale before grading | `milkAndBlock` `dairy-operations.ts:487` | source-verified |

## Full trace

- **Public tool/schema:** `milk_and_block`, `sell_product` (milk lot), `grade_lot`.
- **Registration/availability:** sale requires `blockReason==='OK'` from persisted cow/tank state.
- **Handler:** `milkAndBlock` computes block then grade; `sccPriceAdjustmentCentsPerCwt` applies calibrated band at settlement; `milkSccDiscountFactor` used by `livestock-depth.ts:342` (DC-02).
- **Engine mutation:** milk lot with components/SCC/grade; rejected milk posts no receivable.
- **Scheduler/Night:** milk settlement at Night (`ledger.ts`, `tick.ts:80`).
- **Persisted state/invariants:** lot components/SCC/grade; `state/invariants.ts:104`.
- **Observation/alert:** SCC/tank-temp/withdrawal alerts in `observe-alerts.ts`.
- **Ledger/NAV:** Class III + component × grade multiplier at settlement; 42¢/lb and 25 units/day are catalog figures (DC-06).
- **Exact symbols:** `woodLactationYieldLbPerDay` `calibrated-livestock.ts`; `milkSccDiscountFactor` `dairy-operations.ts:568`; `sccPriceAdjustmentCentsPerCwt` `calibrated-livestock.ts:204`; `milkAndBlock` `dairy-operations.ts:461`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Component prices from persisted components (pass). SCC bands disagree across readout vs settlement (DC-02). Reject at ≥750k or positive screen (pass at settlement). Grades persisted (pass). Price literals drift (DC-06).
