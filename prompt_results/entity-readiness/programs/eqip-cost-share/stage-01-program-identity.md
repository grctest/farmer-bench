# Stage 1 — Program identity (`eqip`)

**Bottom line: PARTIAL (EQ-01).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | One definition `COST_SHARE_DEFINITIONS.eqip` (`tools/registry/programs.ts:117-129`), one handler path `apply_grant` (`:248,429-583`); unique registry name. |
| Reachable | PASS | Phase `M/A/E`, non-placeholder; requires `programId` that resolves to `eqip` and positive `acres` (`:456-467`). |
| Executed | PASS | Calls `evaluateExtendedProgram` with the definition (`:487-506`). |
| Effective | PARTIAL | Published definition rate 4,500¢/acre and lag 45 days conflict with `CALIBRATED_PROGRAMS.eqip` 3,400–4,200¢/acre and 60–120 days (`calibrated-finance.ts:325-333,346-352`) — EQ-01. |
| Observable | PASS | Response publishes `costSharePct`, `rateCentsPerAcre`, `eligibleCostCents`, `paymentBasis`, `reimbursementLagDays` (`:573-582`) — but the published values disagree with the calibrated authority. |
| Settled | PASS | Scheduled grant receipt at Night. |
| Repeatable | NOT PROBED | — |

**Doc check (committed-artifact).** `lat.md/information-programs.md:31` points to `CALIBRATED_PROGRAMS` for EQIP terms; `lat.md/enterprise-economics.md:59-63` names the EQIP tool path. Neither reconciles the 4,500/45-day tool values with the calibrated band, so EQ-01 is a source-vs-calibration finding rather than a stale doc claim.

Runtime **not re-probed**.
