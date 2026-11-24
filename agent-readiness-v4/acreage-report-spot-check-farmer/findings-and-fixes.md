# Findings and fixes — acreage-report and spot-check farmer (v4)

Severity-ranked, re-derived against current source. v1/v2 have no folder for prompt 91; v2 `certified-organic-ecosystem-farmer` stage-6 statuses and v3 findings were consulted and each item re-verified. Probe basis: one light seed-1 dispatcher probe from `/tmp/opencode/v4-probe.ts` confirming `close_program_documents` is exposed; a full filing→Day-215 A/B was not rerun, so those items are **source-verified, runtime not re-probed**. No probe result is fabricated.

## Status summary

| ID | Severity | v3 | v4 | One-line change |
|---|---|---|---|---|
| AR-01 | HIGH | NEW | FIXED | Readout shares settlement acreage evidence and `plantedSource`. |
| AR-02 | HIGH | NEW | FIXED | FSA bookkeeping keys filtered from stacking set. |
| AR-03 | HIGH | NEW | FIXED | ARC branch uses `arcPaymentCents` + calibrated netting. |
| AR-04 | MEDIUM | still-open | FIXED | Public `close_program_documents` tool exists. |
| AR-05 | MEDIUM | still-open | PARTIAL | Calibrated prices/netting live; signup window unused. |
| AR-06 | MEDIUM | NEW | still-open | ARC benchmark unverifiable. |
| AR-07 | MEDIUM | NEW | still-open | CRP bypasses stacking gate. |
| AR-08 | LOW | NEW | still-open | Perpetual pending notice. |
| AR-09 | LOW | still-open | still-open | FSA dues missing from observation. |
| AR-10 | INFO | FIXED | FIXED | Prior v2 deadline/eligibility/conflict/payment fixes hold. |

## AR-01 — HIGH — FIXED

**Evidence.** `get_fsa_payment` (`src/farmbench/tools/registry/finance.ts:1113-1174`) delegates to `fsaPaymentReadout` (`src/farmbench/engine/fsa.ts:50-135`), which uses `fsaPlantedAcresForCrop` (`:76`) and publishes `plantedSource` (`:93`); missing-report checking is opt-in (`:107-109`). Settlement uses the same helper. **Fix.** None.

## AR-02 — HIGH — FIXED

**Evidence.** `NON_PROGRAM_PREFIXES` (`src/farmbench/tools/registry/programs.ts:144-152`) now contains `fsa_election_day:` and `fsa_acreage_day:`, so those keys are excluded from `stackableApplications` (`:161`). **Fix.** None.

## AR-03 — HIGH — FIXED

**Evidence.** `src/farmbench/engine/fsa.ts:121-127` calls `arcPaymentCents` with benchmark and `spot * aphYield`, and nets through `fsaNetPaymentCents` (`:128`). The readout returns `grossPaymentCents`, `sequestrationCents` and `paymentCents` (`finance.ts:1150-1155`). **Fix.** None.

## AR-04 — MEDIUM — FIXED

**Evidence.** `close_program_documents` registered at `src/farmbench/tools/registry/programs.ts:927-960`; probe confirms exposure. **Fix.** None (payment gating on closure is a separate design decision).

## AR-05 — MEDIUM — PARTIAL

**Evidence.** `FSA_CALIBRATED_REFERENCE_CENTS`/`fsaNetPaymentCents` now used at `src/farmbench/engine/fsa.ts:68-73,128` and `src/farmbench/engine/programs.ts:1079`; `fsaSignupOpen` (`calibrated-finance.ts:250`) still has no caller. **Residual fix.** Enforce or explicitly disclaim the signup window.

## AR-06 — MEDIUM — still-open

**Evidence.** `recordArcBenchmark` (`src/farmbench/engine/programs.ts:933-951`) validates only non-empty yields/year, with no cross-check to `state.programs.aph` or field history. **Fix.** Validate against actual history with bounded tolerance and require three years for Olympic averaging.

## AR-07 — MEDIUM — still-open

**Evidence.** `enroll_crp` (`src/farmbench/tools/registry/leases.ts:840-897`) has no `programStackingAllowed`/`programStackingConflict` call. **Fix.** Call the gate with `crp:<parcelId>` and return `PROGRAM_CONFLICT`.

## AR-08 — LOW — still-open

**Evidence.** `src/farmbench/engine/finance/compliance-night.ts:152-167` emits `PROGRAM_APPLICATION_PENDING` for any non-empty applications array every night. **Fix.** Gate on an unresolved application seam.

## AR-09 — LOW — still-open

**Evidence.** `src/farmbench/engine/observe.ts#namedDeadlines:1608-1770` omits FSA dates; `upcomingNamedDeadlines` names the read-only `get_fsa_payment` as enabling tool. **Fix.** Add FSA deadlines with action enabling tools.

## AR-10 — INFO — FIXED

**Evidence.** Day-30 deadline, `fsaEligibility`, same-crop ARC/PLC conflict, post-harvest evidence fallback, cost-share rejection paths/disclosure and recoverable status codes remain present as verified in v3. **Fix.** None.

## v3 findings closed by applied fixes

AR-01, AR-02, AR-03, AR-04 and AR-10 are verified closed by the post-v3 FSA state-derived-read and program-document-closure remediation. AR-05 is partially closed. AR-06, AR-07, AR-08 and AR-09 remain open. No NEW or REGRESSED defects in v4.
