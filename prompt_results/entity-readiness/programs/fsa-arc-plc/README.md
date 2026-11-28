# FSA ARC/PLC program — current-source audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — eligibility, deadlines, payment computation, Night posting, once-only guard, spot check and document closure are live; three observation/doc gaps remain. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, default opening (base acres for corn/soybean/winter_wheat, no election), horizon 365 days / 1460 ticks. **source-verified** = direct current `src/farmbench/**` read; **committed-artifact** = `lat.md/information-programs.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No dispatcher, `bun test`, check chain or live provider. Runtime **not re-probed**.

## Live authority (source-verified)

`engine/programs.ts`: `fsaEligibility:168-200`, `arcPaymentCents:241-261`, `plcPaymentCents:212-230`, `postFsaArcPlc:1219-1396`, constants `FSA_AGI_CEILING_CENTS=90,000,000` (`:140`), `FSA_PAYMENT_LIMIT_CENTS=12,500,000` (`:138`), `FSA_BASE_ACRE_FACTOR_PCT=85` (`:146`), `ARC_REVENUE_GUARANTEE_PCT=86` (`:142`), `ARC_MAX_PAYMENT_PCT=10` (`:144`), deadlines 30/137/215 (`:119-123`), `FSA_ACREAGE_SPOT_TOLERANCE_PCT=5` (`:674`). Night caller `engine/finance/lending-night.ts:127`. Tool surface `tools/registry/programs.ts#apply_grant:248-772`, `tools/registry/observe.ts#get_programs:1217`, `close_program_documents` (`programs.ts:1019-1131`).

## Top findings

| ID | Sev | Summary |
|---|---|---|
| FA-01 | Medium | `get_programs` eligibility uses current day, not the recorded election day |
| FA-02 | Medium | FSA document-closure gate has no published default document set at `close_program_documents` |
| FA-03 | Low | `signupWindowUnenforced` readout field contradicts its own doc comment |

## Now-fixed

`fsaEligibility` is live (in `engine/programs.ts`, called from registry:663 and observe:1234); `crpEnrollmentEffects` **has** a production caller (`leases.ts:1719`) — the prompt's "no caller" premise is resolved; `postFsaArcPlc` runs at Night with a `fsa_paid:` once-guard, spot check and doc-closure gate.

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-01-identity-terms.md](stage-01-identity-terms.md) | PASS |
| 2 | [stage-02-eligibility-enrolment.md](stage-02-eligibility-enrolment.md) | PASS |
| 3 | [stage-03-acreage-deadlines-records.md](stage-03-acreage-deadlines-records.md) | PASS |
| 4 | [stage-04-payment-computation.md](stage-04-payment-computation.md) | PASS |
| 5 | [stage-05-night-posting.md](stage-05-night-posting.md) | PASS |
| 6 | [stage-06-live-path-advisory.md](stage-06-live-path-advisory.md) | PASS (now-fixed) |
| 7 | [stage-07-observation-alerts.md](stage-07-observation-alerts.md) | PARTIAL (FA-01/03) |
| 8 | [stage-08-profit-invariants-repeatability.md](stage-08-profit-invariants-repeatability.md) | NOT VERIFIABLE |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).
