# Scenario-readiness audit: acreage-report and spot-check farmer (v3)

## Scope

Fresh re-analysis of whether the narrow program-paperwork tech tree works end-to-end over one 365-day season through the public dispatcher, using fixed seed `1` and no live model provider. The lens is the reporting gate that releases FSA payments: planted-history orientation, acreage reports, tolerance spot checks, document closure, stacking, receivables, and profit. Yield maximisation, new programme selection, disaster claims, and marketing are out of scope except where a reporting decision changes them.

The audit is derived from current `src/` and current `lat.md/` (not copied from v1/v2). Prior v2 material was used only to check which old findings still hold.

## Method

1. Read the non-test design docs (focus: `lat.md/information-programs.md#Programs`, `lat.md/land-water.md#Crop history and rotation`, `lat.md/compliance-trade.md#Records and logbooks`, `lat.md/finance.md#Lifecycles and reports`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/finance-night.md`, `lat.md/error-model.md`, `lat.md/scoring.md`) and root `README.md`.
2. Read the live implementation: `src/farmbench/engine/programs.ts`, `src/farmbench/tools/registry/programs.ts`, `src/farmbench/tools/registry/finance.ts`, `src/farmbench/tools/registry/finance-filings.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/engine/finance/transfers-night.ts`, `src/farmbench/engine/calibrated-finance.ts`, and all live call sites of the named symbols.
3. Probed seed `1` through `createRun`/`createSession`/`invokeTool` (public dispatcher): filing, elections, conflicting elections, cost-share, spot-check boundaries, planted-field setup, Day-215 Night settlement, and a 365-day advance. Probes ran against a byte-identical working copy because the workspace filesystem intermittently returns EIO; all cited source files were hash-matched to `/workspace/farmer-bench`.

## FRESH bottom line

**What works now.** The core reporting gate is live and economical. `file_acreage_report` and the `arc_plc` branch of `apply_grant` write real application keys; `fsaEligibility` is now called at filing with the real day-30 deadline; same-crop ARC/PLC double election now returns `PROGRAM_CONFLICT`; cost-share runs through `evaluateExtendedProgram` with reachable preapproval/conservation/conflict rejections; Day-215 Night posting (`postFsaArcPlc`) uses standing crop, then field history, then base acres as evidence, so a normal harvest no longer voids payment. A/B probe: accurate 20-acre filing paid 306,000c at Day 215; a 40-acre filing was withheld with `FSA_SPOT_CHECK_FAILED`, a 306,000c cash difference. EQIP books a real receivable, discloses its 50% cost-share math, and settles to cash through `grantReceiptsNight`.

**What breaks now.** The agent-facing readout disagrees with settlement: `get_fsa_payment` measures planted acres from standing crop only, so it reports `PLANTED_ACRES_MISMATCH` for an accurate no-standing-crop report that Night pays; it also forces that check whenever a report exists, even without `spotCheck: true`; and its ARC branch computes a PLC-style shortfall, reporting 0c for an ARC election that actually pays 306,000c. Stacking has a new hard block: two crop elections create `fsa_election_day`/`fsa_acreage_day` bookkeeping keys that `NON_PROGRAM_PREFIXES` does not filter, so `programStackingAllowed` self-conflicts and rejects a later EQIP application. Document closure has no public tool at all; calibrated 2026 reference prices and 5.7% sequestration are dead code; `enroll_crp` bypasses the stacking gate; and `record_arc_benchmark` lets caller-supplied yields/price manufacture the payment base with no cross-check to actual history.

**Post-v2 status:** most formerly critical money/crash findings are FIXED and verified (enrolment deadline, eligibility wiring, ARC/PLC same-crop conflict, harvest/payment, cost-share rejection paths, cost-share disclosure, recoverable result codes). Still open by design/external data: calibrated FSA prices/sequestration and provisional zero-rate disaster programs. The new findings above are current-code defects, not v2 carryovers.

## Findings at a glance

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| AR-01 | HIGH | NEW | `get_fsa_payment` spot check uses standing crop only and contradicts Day-215 settlement; also runs unrequested when a report exists. |
| AR-02 | HIGH | NEW | Two crop elections leave `fsa_election_day`/`fsa_acreage_day` keys in the stackable set, so `programStackingAllowed` rejects later EQIP/CRP applications. |
| AR-03 | HIGH | NEW | `get_fsa_payment` ARC branch uses PLC shortfall math and reports 0c for an ARC election that settles at 306,000c. |
| AR-04 | MEDIUM | still-open | `programDocumentClosure` is engine-only; no public document-closure tool gates payment. |
| AR-05 | MEDIUM | still-open | Calibrated FSA reference prices, signup window and 5.7% sequestration are unused; live path uses provisional prices. |
| AR-06 | MEDIUM | NEW | `record_arc_benchmark` accepts unverifiable caller yields/price; 3-year Olympic averaging is unreachable in year 0. |
| AR-07 | MEDIUM | NEW | `enroll_crp` never calls the stacking gate; EQIP/CRP exclusivity is one-sided. |
| AR-08 | LOW | NEW | `PROGRAM_APPLICATION_PENDING` notice is emitted every night forever after any application. |
| AR-09 | LOW | still-open | FSA due dates are absent from `Observation.deadlines`; `get_upcoming_obligations` names a read-only tool as the FSA-payment enabling tool. |
| AR-10 | INFO | FIXED | Verified v2 fixes: deadline alignment, eligibility, same-crop ARC/PLC conflict, post-harvest payment, extended-program rejections, cost-share disclosure, recoverable statuses. |

## Document map

- [stage-1-orientation.md](stage-1-orientation.md) — planted history, programme eligibility, report dues, and what the agent actually sees.
- [stage-2-acreage-reports.md](stage-2-acreage-reports.md) — report keys, idempotency, and binding to planted acres.
- [stage-3-spot-checks.md](stage-3-spot-checks.md) — tolerance math, pass/fail, and the readout/settlement split.
- [stage-4-document-closure.md](stage-4-document-closure.md) — closure semantics and the missing public tool.
- [stage-5-stacking.md](stage-5-stacking.md) — ARC/PLC, EQIP/CRP, and the bookkeeping-key collision.
- [stage-6-receivables.md](stage-6-receivables.md) — FSA and cost-share valuation, haircuts, and settlement timing.
- [stage-7-profit.md](stage-7-profit.md) — seed-1 A/B profit effect of accurate vs sloppy acres.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, v1/v2 status, exact file/symbol fixes.

## Severity legend

- **HIGH** — blocks or materially misleads a core loop action (filing, checking, stacking, payment).
- **MEDIUM** — real correctness/economy gap with a workaround or partial exposure.
- **LOW** — advisory noise or poor ergonomics; loop still completes.
- **INFO / FIXED** — verified working, included for current-state accounting.
