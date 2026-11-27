# Stage 5 — Health and biosecurity (mastitis, SCC, HPAI)

**Verdict: Mostly functional.** Mastitis probabilities, withdrawals, milk-block reasons and HPAI hold are live. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Mastitis 0.004/day (2x) / 0.008/day (3x) at Night and per-cow | `src/farmbench/engine/livestock-cohorts.ts:1052-1088`; `src/farmbench/engine/livestock-tick.ts:833-848` | source-verified |
| `milkAndBlock` reasons OK/WITHDRAWAL/TEMPERATURE/SCC | `src/farmbench/engine/dairy-operations.ts:461-515` | source-verified |
| HPAI added only for dairy + 14-day milk hold | `src/farmbench/engine/livestock-disease.ts:27-39`, `:229-231`; `livestock-reportable.ts` (`applyDairyHpaiMilkHold`) | source-verified |
| Injectable 18–28 d, feed 5–7 d, milk discard 72–96 h constants | `src/farmbench/engine/calibrated-livestock.ts:393-502` (withdrawal rules) | source-verified |
| `recordTreatment`/`withdrawalTicksRemaining` | `src/farmbench/engine/livestock-health.ts:35/:66` | source-verified |

## Full trace

- **Public tool / exact schema.** Treat/vet/milking/tank tools; no caller can declare a cow clean (`withdrawalActive` computed from persisted records).
- **Handler / engine mutation.** Mastitis increments `scc` via `mastitisSccUplift`; disease infection sets quarantine and HPAI hold; `milkAndBlock` dumps milk and sets `blockReason`.
- **Night caller.** Mastitis draw and disease roll at Night; `dairyPerCow` consumes persisted withdrawal/tank/SCC.
- **State + invariants.** `herd.scc`, `mastitis`, `treatments`, `disease`, milk hold; invariants bound enum/values.
- **Observation / alert.** Tank, SCC and treatment alerts with enabling tools.
- **Ledger / NAV.** Dumped milk posts a real loss (`dumpedMilkLossCents`); blocked sales earn no cash.
- **Exact source symbols.** `advanceDairyCows` `livestock-cohorts.ts:1052`; `milkAndBlock` `dairy-operations.ts:461`; `applyDairyHpaiMilkHold` `livestock-disease.ts:5`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- `saleBlockedReason` is **not** a standalone helper; it is owned by `milkAndBlock` (`blockReason`) as the prompt notes — no stale symbol issue.
- Positive antibiotic screen rejection lives in `milkSettlementMultiplier.rejected` (`dairy-operations.ts:640`). Pass.
