# Stage 5 — Health and biosecurity

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding DC-02 (two SCC tables).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Mastitis 0.004/day (2x) / 0.008/day (3x) from persisted milking schedule | `engine/livestock-disease.ts:151`, `engine/calibrated-livestock.ts` | source-verified |
| `recordTreatment` / withdrawal 18–28 d injectable, 5–7 d feed, 72–96 h milk discard | `engine/livestock-health.ts:35/:66`, `calibrated-livestock.ts:413-444` | source-verified |
| Positive antibiotic screen rejects milk; `blockReason` OK/WITHDRAWAL/TEMPERATURE/SCC | `dairy-operations.ts:46/:487` (`milkAndBlock`) | source-verified |
| HPAI isolation + 14-day milk hold persists and blocks sales | `livestock-disease.ts:27`, `livestock-reportable.ts` | source-verified |
| Two SCC tables (settlement vs readout) | `calibrated-livestock.ts:204-238` vs `dairy-operations.ts:568-574` | source-verified |

## Full trace

- **Public tool/schema:** `record_treatment`, `call_vet`, `milk_and_block`, `get_livestock_guide`.
- **Registration/availability:** treatment/reportable tools require owned herd.
- **Handler:** `advanceHerdDisease` rolls mastitis/HPAI; `milkAndBlock` computes `blockReason` from persisted cow/tank state.
- **Engine mutation:** mastitis cases, SCC, withdrawal ticks, milk hold; sale gate blocks.
- **Scheduler/Night:** disease/milk advanced nightly (`runTick`).
- **Persisted state/invariants:** health, SCC, withdrawals, hold; `state/invariants.ts:104`.
- **Observation/alert:** mastitis/SCC/hold alerts in `observe-alerts.ts`.
- **Ledger/NAV:** rejected milk posts no receivable; treatment/vet fee posts once.
- **Exact symbols:** `advanceHerdDisease` `livestock-disease.ts:151`; `recordTreatment` `livestock-health.ts:35`; `milkAndBlock` `dairy-operations.ts:461`; `sccPriceAdjustmentCentsPerCwt` `calibrated-livestock.ts:204`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Mastitis hazard and withdrawals live (pass). Antibiotic screen and HPAI hold gate sales (pass). `saleBlockedReason` correctly owned by `milkAndBlock` (verified, no finding). SCC band inconsistency across readout vs settlement (DC-02).
