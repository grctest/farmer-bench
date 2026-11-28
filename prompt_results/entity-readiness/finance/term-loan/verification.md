# Verification — `term loan`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Evidence classes used here

- **source-verified** — direct read of current `src/` at audit time; proves presence, wiring and arithmetic, not runtime success.
- **committed-artifact** — a dated committed file; evidence of what was generated, not of today's behavior.
- **runtime-probed** — a fixed-seed public-dispatcher run; none were authorized here.
- **historical** — prior report content; cannot establish current status.
## Method

Source-first direct reads of current `src/`; no `bun test`, full check chain or live model provider; no fixed-seed dispatcher probe authorized. Runtime success is not claimed.
## Symbol verification

`issueTermLoan` terms validation and balanced posting (`finance.ts:370-421`), `creditDecision` underwriting (`credit.ts:215-273`), nightly accrual/service/rollover (`finance/lending-night.ts:64-189`), covenant constants and lien gate (`lender.ts:22-34,66-88,661-691,795+`), default memory (`credit.ts:490-500`), ledger/invariant/scoring guards — all **source-verified**.
## Finding verification

| ID | Severity | Evidence class | Current status |
|---|---|---|---|
| TL-01 | Medium | source-verified / committed-artifact | open |
| TL-02 | Medium | source-verified / committed-artifact | open |
| TL-03 | Medium | source-verified / committed-artifact | open |
| TL-04 | Medium | source-verified / committed-artifact | open |
| TL-05 | Medium | source-verified / committed-artifact | open |
| TL-06 | Low | source-verified / committed-artifact | open |

## What source-only evidence cannot establish

Dispatcher success, runtime idempotency and entity profitability are not claimed; committed artifacts are dated evidence only.

## Verdict

**Partially functional** — core instrument loop is source-verified present with the findings above; economic viability is not evidenced by a per-entity fixed-seed path.
