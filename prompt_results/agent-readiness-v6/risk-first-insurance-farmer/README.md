# Risk-first/insurance-and-survival farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC). Prior v6 deliverables were committed at `265dcc16` (2026-11-27 21:12); every claimed gap below was re-verified by direct reads after commits `d65e9624` and `b22a8a34`. Prior audit text is retained only as **historical** leads.

## Overall verdict: Partially functional

Technical support: Coverage, obligations, incident playbooks, crop/non-crop claims, appeals, grants and insolvency guards are source-supported with live Night callers. The prior self-attested-documents mint is **fixed** (F16-01): `report_crop_loss` and `appeal_insurance_denial` derive evidence from filed state. No new core-loop defect was source-verified; the residual gap is **F16-02 (Low)**: `advanceIncidentsNight` posts one unmitigated-loss charge and flips the incident to `escalated`, after which no further loss accrues.

Economic viability: **Not verifiable from source alone.** Solvency through day 365 with a denied/late claim and an unmitigated incident was not measured on a fixed seed; no runtime probe was run.

## Persona parameters and evidence policy

- Seed: `--seed 1` (persona parameter recorded; dispatcher run NOT executed).
- Ruleset: `standard`; livestock detail: `herd`; opening scenario: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified**, **committed-artifact**. No claim is labelled **runtime-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live model provider was executed.
- Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Scope

Defensive insurance, claims, disaster aid, incidents, upkeep/debt and solvency. Crop/livestock production physics are out of scope except as loss triggers.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Coverage | Fully functional by source | [stage-2-coverage.md](stage-2-coverage.md) |
| 3 | Prevention and obligations | Fully functional by source | [stage-3-prevention-and-obligations.md](stage-3-prevention-and-obligations.md) |
| 4 | Incident response | Partially functional | [stage-4-incident-response.md](stage-4-incident-response.md) |
| 5 | Claims and aid | Fully functional by source | [stage-5-claims-and-aid.md](stage-5-claims-and-aid.md) |
| 6 | Settlement and solvency | Fully functional by source | [stage-6-settlement-and-solvency.md](stage-6-settlement-and-solvency.md) |
| 7 | Outcome and repeatability | Not verifiable | [stage-7-outcome-and-repeatability.md](stage-7-outcome-and-repeatability.md) |

## Top open issues

1. F16-02 (**Low**) — `advanceIncidentsNight` posts one unmitigated-loss charge and sets `status: 'escalated'`; subsequent nights skip it because the guard requires `status === 'open'`, so an unanswered incident stops accruing loss after one missed deadline.

## Now-fixed / re-verified fixed items

- **F16-01 — FIXED (re-verified).** `report_crop_loss` derives `documentsComplete` from `claimDocumentsFiledForCrop` (insurance.ts:371) and echoes the caller flag in `ignoredArgs` (294-300); `insuranceAppealDecision` receives the same state-derived evidence (641). No regression in current source.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
