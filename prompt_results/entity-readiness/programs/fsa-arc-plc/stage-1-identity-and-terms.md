# Stage 1: Identity and terms

Verdict: **Partial** · Evidence class: **source-verified** (no runtime probe)

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `get_programs` is a provider-visible observe tool; it publishes per-crop `programId: 'arc_plc'`, deadlines, signup window and payment readout | `src/farmbench/tools/registry/observe.ts#get_programs` (`observe.ts:1304-1410`) |
| Reachable | Read-only, phase `*`; no cash or prerequisite needed to read terms | `observe.ts:1307` |
| Executed | Election is written by `apply_grant`; terms are computed, not stored | `src/farmbench/tools/registry/programs.ts:504` |
| Effective | Payment math consumes the constants below | `src/farmbench/engine/programs.ts#arcPaymentCents` (`programs.ts:397-417`) |
| Observable | Deadline rows `fsa_election` (day 30 basis), `fsa_acreage_report` (137), `fsa_payment` (215) with enabling tools | `observe.ts:1350-1367` |
| Settled | Not this stage | — |
| Repeatable | Constants are exported and shared by Night and readout | `src/farmbench/public/engine-finance.ts:193-206` |

## Trace and notes

- `FSA_ENROLMENT_DEADLINE_DAY = FSA_DEADLINE_BASIS_DAY` (30) at `programs.ts:123`, `FSA_ACREAGE_REPORT_DEADLINE_DAY = 137` at `:125`, `FSA_PAYMENT_DAY = 215` at `:127`.
- AGI ceiling `90_000_000c`, payment limit `12_500_000c`, `ARC_REVENUE_GUARANTEE_PCT = 86`, `ARC_MAX_PAYMENT_PCT = 10`, `FSA_BASE_ACRE_FACTOR_PCT = 85` at `programs.ts:293-301`.
- The three headline constants are exported but `get_programs` does not print the AGI ceiling or payment limit as named rows; the agent sees deadlines and the payment readout instead. That is a documentation/observability gap (Low, see F-04), not a broken authority.
- Signup window comes from `FSA_CALIBRATED_RULES` (`calibrated-finance.ts:286`) and `fsaSignupOpen` (`:298`).

Findings: F-04.
