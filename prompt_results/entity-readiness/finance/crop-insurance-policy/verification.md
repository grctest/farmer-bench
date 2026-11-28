# Verification — `crop insurance policy`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Evidence classes used here

- **source-verified** — direct read of current `src/` at audit time; proves presence, wiring and arithmetic, not runtime success.
- **committed-artifact** — a dated committed file; evidence of what was generated, not of today's behavior.
- **runtime-probed** — a fixed-seed public-dispatcher run; none were authorized here.
- **historical** — prior report content; cannot establish current status.
## Method

Source-first direct reads of current `src/`; no `bun test`, full check chain or live model provider; no fixed-seed dispatcher probe authorized. Runtime success is not claimed.
## Symbol verification

`createInsurancePolicy` catalog-bound terms, `indemnityCents` live at day-365 settlement (`insurance-night.ts:233-238`), `preventedPlantingCents` 0.55 and dedupe key, appeal/denial machinery, premium billing on due day, insurance-maintained covenant (`lender.ts:374-378`), lien gate, `assertInsuranceState` payout guard, balanced ledger and observation deadlines/hold flags — all **source-verified**.
## Finding verification

| ID | Severity | Evidence class | Current status |
|---|---|---|---|
| CI-01 | Medium | source-verified / committed-artifact | open |
| CI-02 | Medium | source-verified / committed-artifact | open |
| CI-03 | Medium | source-verified / committed-artifact | open |
| CI-04 | Low | source-verified / committed-artifact | open |

## What source-only evidence cannot establish

Dispatcher success, runtime idempotency and entity profitability are not claimed; committed artifacts are dated evidence only.

## Verdict

**Partially functional** — core instrument loop is source-verified present with the findings above; economic viability is not evidenced by a per-entity fixed-seed path.
