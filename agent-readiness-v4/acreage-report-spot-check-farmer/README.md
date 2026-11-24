# Acreage-report and spot-check farmer — agentic readiness audit (v4)

Fresh current-state re-analysis of prompt 91 (`prompts/91-acreage-report-spot-check-farmer.md`): can a program-paperwork filer file acreage that survives tolerance spot-checks, close documents and keep stacking eligibility through Day-215 payment?

## Scope

- In scope: the seven prompt §3 stages and the §4 symbols in `engine/programs.ts`, the acreage/program tools, `buildObservation`, Night/year-end settlement and receivables valuation.
- Out of scope: yield maximisation, new programme selection, disaster claims and marketing except where a reporting decision changes them.

## Method

1. Read the prompt in full and the v3 `acreage-report-spot-check-farmer/` README, findings and all seven stage docs; v1/v2 have no folder for this prompt. The v2 `certified-organic-ecosystem-farmer` stage-6 status table was consulted as reference. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation) to learn which v3 findings were fixed after v3.
2. Re-opened every cited `src/...` file and confirmed each symbol/line against the current tree, including the new `engine/fsa.ts` readout and the registries.
3. Light seed-1 probe from `/tmp/opencode/v4-probe.ts`: `close_program_documents` **present** in the public tool registry. An earlier probe attempt did not exercise a full filing→Day-215 A/B, so settlement-side findings are **source-verified, runtime not re-probed**. No probe result is fabricated.

## Fresh bottom line

Most of v3's new HIGH defects are closed by the post-v3 FSA state-derived-read and document-closure fixes. **FIXED**: AR-01 (`get_fsa_payment` now uses `fsaPaymentReadout`, sharing `fsaPlantedAcresForCrop` evidence and `plantedSource` with settlement), AR-02 (`fsa_election_day:`/`fsa_acreage_day:` are filtered from the stacking set), AR-03 (the ARC branch now calls `arcPaymentCents` and nets sequestration), AR-04 (a real `close_program_documents` tool exists, probe-confirmed), and AR-10 (prior v2 fixes). **AR-05 PARTIAL**: calibrated reference prices and `fsaNetPaymentCents` now reach live engine paths, but `fsaSignupOpen` remains unused. Still open: unverifiable ARC benchmarks (AR-06), one-sided CRP stacking (AR-07), perpetual pending notices (AR-08) and missing FSA dues in observation (AR-09). No REGRESSED defects.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| AR-01 | HIGH | FIXED | Readout now shares settlement evidence and reports `plantedSource`. |
| AR-02 | HIGH | FIXED | Bookkeeping keys filtered from the stacking set. |
| AR-03 | HIGH | FIXED | ARC branch uses `arcPaymentCents` + calibrated netting. |
| AR-04 | MEDIUM | FIXED | Public `close_program_documents` tool now exists (probe-confirmed). |
| AR-05 | MEDIUM | PARTIAL | Calibrated prices/netting live; signup window still unused. |
| AR-06 | MEDIUM | still-open | `record_arc_benchmark` still accepts unverifiable yields. |
| AR-07 | MEDIUM | still-open | `enroll_crp` still bypasses the stacking gate. |
| AR-08 | LOW | still-open | Pending notice still emitted every night. |
| AR-09 | LOW | still-open | FSA dues still absent from observation. |
| AR-10 | INFO | FIXED | Prior v2 deadline/eligibility/conflict/payment fixes verified. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Planted history, eligibility, report dues and observation |
| [stage-2-acreage-reports.md](stage-2-acreage-reports.md) | Report keys, idempotency, binding to acres |
| [stage-3-spot-checks.md](stage-3-spot-checks.md) | Tolerance math and readout/settlement consistency |
| [stage-4-document-closure.md](stage-4-document-closure.md) | Closure semantics and the new public tool |
| [stage-5-stacking.md](stage-5-stacking.md) | ARC/PLC, EQIP/CRP and bookkeeping-key filtering |
| [stage-6-receivables.md](stage-6-receivables.md) | FSA/cost-share valuation, haircuts, Day-215 settlement |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed effect of accurate vs sloppy acres |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **HIGH** — blocks or materially misleads filing, checking, stacking or payment.
- **MEDIUM** — real correctness/economy gap with a workaround or partial exposure.
- **LOW** — advisory noise or poor ergonomics; loop still completes.
- Status: **FIXED** verified closed; **PARTIAL** improvement with residual; **still-open** re-confirmed; **NEW**/**REGRESSED** none for this scenario.
