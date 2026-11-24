# Stage 6 — Receivables (acreage reporting, v4)

Calibrated reference prices and sequestration now reach live engine payments; the signup window is still dead.

**Works (PARTIAL AR-05).** `FSA_CALIBRATED_REFERENCE_CENTS` and `fsaNetPaymentCents` are imported and used in `src/farmbench/engine/fsa.ts:3-5,68-73,128` and `src/farmbench/engine/programs.ts:3-4,118,1079`, so the ARC/PLC readout and Day-215 settlement use calibrated 2026 references and net down gross by sequestration. The v3 "calibrated prices are dead code" claim is obsolete for the payment path.

**Still broken.** `fsaSignupOpen` (`src/farmbench/engine/calibrated-finance.ts:250`) has no caller outside its module, so the documented signup window is not enforced. `record_arc_benchmark` can still manufacture a benchmark (AR-06). EQIP cost-share disclosure and `grantReceiptsNight` settlement remain live (AR-10). Source-verified, runtime not re-probed.
