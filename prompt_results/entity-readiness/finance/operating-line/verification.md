# Verification — `operating line`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Evidence classes used here

- **source-verified** — direct read of current `src/` at audit time; proves presence, wiring and arithmetic, not runtime success.
- **committed-artifact** — a dated committed file; evidence of what was generated, not of today's behavior.
- **runtime-probed** — a fixed-seed public-dispatcher run; none were authorized here.
- **historical** — prior report content; cannot establish current status.
## Method

Source-first direct reads of current `src/`; no `bun test`, full check chain or live model provider; no fixed-seed dispatcher probe authorized. Runtime success is not claimed.
## Symbol verification

`DEFAULT_PRIME_PCT = 8.0` (`credit.ts:686`), `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500,000` (`:78`), `creditDecision` eligibility (`:215-273`), nightly rate/accrual/rollover (`finance/lending-night.ts:64-189`), covenant day 306 and thresholds and lien gate (`lender.ts:66-88,661-691,795+`), default memory (`credit.ts:490-500`), balanced ledger (`ledger.ts:141-168`), `computeNav` liabilities and invariant hub — all **source-verified**.
## Finding verification

| ID | Severity | Evidence class | Current status |
|---|---|---|---|
| OL-01 | Medium | source-verified / committed-artifact | open |
| OL-02 | Medium | source-verified / committed-artifact | open |
| OL-03 | Medium | source-verified / committed-artifact | open |
| OL-04 | Medium | source-verified / committed-artifact | open |
| OL-05 | Medium | source-verified / committed-artifact | open |

## What source-only evidence cannot establish

Dispatcher success, runtime idempotency and entity profitability are not claimed; committed artifacts are dated evidence only.

## Verdict

**Partially functional** — core instrument loop is source-verified present with the findings above; economic viability is not evidenced by a per-entity fixed-seed path.
