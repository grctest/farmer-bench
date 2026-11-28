# Verification — `option position`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Evidence classes used here

- **source-verified** — direct read of current `src/` at audit time; proves presence, wiring and arithmetic, not runtime success.
- **committed-artifact** — a dated committed file; evidence of what was generated, not of today's behavior.
- **runtime-probed** — a fixed-seed public-dispatcher run; none were authorized here.
- **historical** — prior report content; cannot establish current status.
## Method

Source-first direct reads of current `src/`; no `bun test`, full check chain or live model provider; no fixed-seed dispatcher probe authorized. Runtime success is not claimed.
## Symbol verification

`optionPremiumCentsPerUnit` default volatility 20 and catalog floor (`options.ts:48-57,90,136-161`), `standingPriceFactor` wired from persisted processor reputation (`advanced-systems.ts:760`), engine-close-only settlement with caller mark/exercise ignored (`:882-897`), `optionSettlementCashFlowCents` live in `financial-lifecycle.ts:24,93`, Night auto-settlement/margin calls, covenant constants/lien gate (`lender.ts:66-88,661-691`), balanced ledger and advanced-systems invariants — all **source-verified**.
## Finding verification

| ID | Severity | Evidence class | Current status |
|---|---|---|---|
| OP-01 | Medium | source-verified / committed-artifact | open |
| OP-02 | Medium | source-verified / committed-artifact | open |
| OP-03 | Medium | source-verified / committed-artifact | open |
| OP-04 | Low | source-verified / committed-artifact | open |
| OP-05 | Medium | source-verified / committed-artifact | open |

## What source-only evidence cannot establish

Dispatcher success, runtime idempotency and entity profitability are not claimed; committed artifacts are dated evidence only.

## Verdict

**Partially functional** — core instrument loop is source-verified present with the findings above; economic viability is not evidenced by a per-entity fixed-seed path.
