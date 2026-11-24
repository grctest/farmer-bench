# Stage 7 — Profit (acreage reporting, v4)

Accurate reporting still changes cash; the v3 A/B was not re-probed but both paths are source-consistent.

**Evidence.** `src/farmbench/engine/fsa.ts:50-135` and `src/farmbench/engine/programs.ts#postFsaArcPlc:947-1017` share evidence helpers, calibrated references and `fsaNetPaymentCents`, so the readout a filing agent sees now reconciles with the Day-215 ledger posting. The v3 probe (20-acre accurate filing paid 306,000c; 40-acre filing withheld with `FSA_SPOT_CHECK_FAILED`) was **not re-probed** in v4 — source-consistent only.

**Still open.** `PROGRAM_APPLICATION_PENDING` is emitted every night for any non-empty applications array (`src/farmbench/engine/finance/compliance-night.ts:152-167`, AR-08), diluting genuine payment notices; FSA dues are absent from observation (AR-09). No NEW or REGRESSED defects.
