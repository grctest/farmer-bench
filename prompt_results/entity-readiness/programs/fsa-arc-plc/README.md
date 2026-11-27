# `arc_plc` program (FSA ARC/PLC) — entity audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — constants, eligibility, election, acreage reporting, payment math, Night posting, once-only marker, spot check and document closure are all wired to live state. Gaps: the program readout recomputes eligibility from the current day, duplicate claims are silent no-ops, and some documented helper/tool boundaries are stale. |
| Economic viability | **Not verifiable** — no authorized fixed-seed 365-day dispatcher probe; economics are source-derived only. |

## Frame / evidence labels

- Seed **7**, ruleset `standard`, opening scenario: shipped default farm with base acres for corn/soybean/winter_wheat, horizon 365 days / 1460 ticks; second-season continuity assessed from source. **No dispatcher probe, `bun test`, full check chain or live provider was run.**
- **source-verified** current `src/farmbench`; **committed-artifact** `lat.md/*.md`, README, CHANGELOG; **runtime-probed** none; **historical** prior audit folders not used for status.

## Verified core loop

- Constants: `FSA_AGI_CEILING_CENTS = 90_000_000`, `FSA_PAYMENT_LIMIT_CENTS = 12_500_000`, `FSA_BASE_ACRE_FACTOR_PCT = 85`, `ARC_REVENUE_GUARANTEE_PCT = 86`, `ARC_MAX_PAYMENT_PCT = 10`, days 30/137/215 and 5% acreage tolerance — `engine/programs.ts:119–148, 674`.
- `fsaEligibility` (programs.ts:168) is **live** in `tools/registry/programs.ts#apply_grant:663` and `tools/registry/observe.ts#get_programs:1238` (prompt's "stale docs" note is correct).
- `apply_grant` enforces the signup window (`fsaSignupOpen`) **or** the legacy day-30 gate (`programs.ts registry:605–621`), validates election/crop/filed acres, and records `arc_plc:ARC|PLC:<crop>` plus day markers.
- `file_acreage_report` (`tools/registry/finance.ts:1267`) enforces day 137 with `DEADLINE_PASSED`/`ACREAGE_REPORT_LATE`, idempotent re-filing, and reports `deadlineDay`.
- `arcPaymentCents` (programs.ts:241) computes integer cents from persisted base acres, benchmark and actual revenue with 86%/10%/85% math and the payment limit.
- `postFsaArcPlc` (programs.ts:1219) runs at Night from `engine/finance/lending-night.ts#settlementSweepsNight:137`, applies late-report, spot-check (`FSA_SPOT_CHECK_CODE`) and document-closure holds, pays once via `fsa_paid:<year>:<crop>`, and posts a balanced cash/gov_payments ledger entry.
- `crpEnrollmentEffects` is **not** advisory-only: it is called in `tools/registry/leases.ts#enroll_crp:1719` for its advisory readout (stale-prompt finding). `allocateExtendedPrograms` has no production caller (only public-barrel exports).

## Top findings

| ID | Sev | Summary |
|---|---|---|
| FP-01 | High | `get_programs` eligibility uses `state.clock.day` instead of the recorded election day |
| FP-02 | Medium | Duplicate payment claims are silent no-ops, not a rejection code |
| FP-03 | Medium | `close_program_documents programId=arc_plc` fails without explicit `requiredDocuments` |
| FP-04 | Low | `crpEnrollmentEffects` has a production caller; prompt's "no caller" premise is stale |

## Stage documents

Existing per-stage evidence matrices and traces are in `stage-01-identity-terms.md` … `stage-08-profit-invariants-repeatability.md`. **Current-source corrections in `findings-and-fixes.md` override any stale claim in those stage documents** (notably stage-03's day-137 statement: the dedicated `file_acreage_report` tool does enforce day 137; FP-01/FP-03 are the live gaps). Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).
