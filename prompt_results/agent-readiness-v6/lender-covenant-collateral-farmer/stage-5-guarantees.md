# Stage 5 — Guarantees

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`request_credit product=government_guaranteed` versus `get_lender_status whatIf=true guaranteePct=...`; underwriting, cap, lag, rate, fee posting, quote-versus-mechanism.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | credit/status tools registered once; `guaranteePct` admitted. | source-verified |
| Reachable | underwriting/cash gates. | source-verified |
| Executed | `request_credit` posts fee via marker; what-if previews it. | source-verified |
| Effective | rate discount + fee from `guaranteePricingCents`. | source-verified — M-43-3 fixed |
| Observable/recoverable | preview exposes `guarantee` object with `feeCents`. | source-verified |
| Settled/durable | fee marker prevents double posting. | source-verified |
| Repeatable/economical | quote matches request posting. | source-verified |

## Complete trace
- **Tool/action and schema:** `request_credit product=government_guaranteed`, `get_lender_status whatIf=true guaranteePct=...`.
- **Handler:** `tools/registry/finance-credit.ts:313-377`; `finance.ts#get_lender:1095,1174`.
- **Engine mutation:** `guaranteePricingCents` posts fee once via `guarantee_fee_paid:` marker.
- **Scheduler/Night caller:** `lending-night.ts` scheduled disbursement settlement.
- **Persisted state/invariants:** monotonic `credit_request_seq`.
- **Observation/alert:** `extras.guarantee` in what-if response.
- **Ledger/NAV:** fee charged once; rate discounted by coverage.
- Exact symbols: src/farmbench/engine/lender.ts#guaranteePricingCents:1007 / #lenderReadoutExtras:1081; src/farmbench/tools/registry/finance.ts:1095,1174; src/farmbench/engine/credit.ts#creditDecision:215 / #creditRateBps:677.

## Positive path
Preview and request a guaranteed loan; assert quoted fee equals posted fee.

## Negative / guard path
Request with insufficient cash; assert `INSUFFICIENT_FUNDS` with required cents and no posting (M-43-3 fixed).

## Findings raised in this stage
None. M-43-3 fixed.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
