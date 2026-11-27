# Verification record — `arc_plc`

## Constraints honored

- Design docs read directly (non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md`); no prior audit folder used for status; only batch-047 output folders written.
- Not run: `bun test`, full check chain, dispatcher/provider probe, live model. Runtime behavior **not re-probed**.
- Not modified: `src/`, `tests/`, catalogs, config, `lat.md/`, golden artifacts, other audit folders.

## Symbol existence check (source-verified)

| Cited symbol / name | Status | Location |
|---|---|---|
| `FSA_ENROLMENT_DEADLINE_DAY=30`, `FSA_ACREAGE_REPORT_DEADLINE_DAY=137`, `FSA_PAYMENT_DAY=215`, `FSA_ACREAGE_SPOT_TOLERANCE_PCT=5` | present | `engine/programs.ts:119/121/123/674` |
| `FSA_AGI_CEILING_CENTS=90_000_000`, `FSA_PAYMENT_LIMIT_CENTS=12_500_000`, `FSA_BASE_ACRE_FACTOR_PCT=85`, `ARC_REVENUE_GUARANTEE_PCT=86`, `ARC_MAX_PAYMENT_PCT=10` | present | `programs.ts:140/138/146/142/144` |
| `fsaEligibility` live callers | present | `tools/registry/programs.ts:663`; `tools/registry/observe.ts:1238` |
| `arcPaymentCents` live callers | present | `programs.ts:1322` (Night); `engine/fsa.ts#fsaPaymentReadout` |
| `postFsaArcPlc` Night caller | present | `engine/finance/lending-night.ts:137` |
| `file_acreage_report` day-137 gate | present | `tools/registry/finance.ts:1304–1315` |
| `close_program_documents` ARC/PLC definition | **absent** (FP-03) | `tools/registry/programs.ts:1028–1035` |
| `get_programs` recorded election day | **absent** (FP-01) | `tools/registry/observe.ts:1239` |
| Duplicate-payment rejection code | **absent** (FP-02) | `programs.ts:1236` |
| `crpEnrollmentEffects` production caller | present (stale premise, FP-04) | `tools/registry/leases.ts:1719` |
| `allocateExtendedPrograms` production caller | absent (advisory) | public-barrel exports only |

## Evidence classes

- **source-verified**: every symbol row and code-path gap above.
- **committed-artifact**: design docs and CHANGELOG used as dated intent only.
- **runtime-probed**: none.
- **historical**: prior audit claims not used to establish status; stage-doc corrections recorded in `findings-and-fixes.md`.

## Arithmetic sanity (source-derived, not runtime)

- ARC guarantee = 86% of benchmark revenue; per-acre payment = min(revenue loss, 10% of benchmark); total = `round(perAcre × baseAcres × 0.85)` capped at 12,500,000¢; then sequestration haircut (`fsaNetPaymentCents`).
- Day-215 payment is blocked by missing/late acreage report, >5% filed-vs-planted variance, invalid ARC benchmark or unclosed documents; each hold emits a specific notice code.
- No fixed-seed 365-day run, duplicate-claim probe or second-season replay was executed; economic outcome is **not verifiable**.
