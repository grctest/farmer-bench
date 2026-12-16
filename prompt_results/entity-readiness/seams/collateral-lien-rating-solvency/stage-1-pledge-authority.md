# Stage 1: Pledge authority

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `record_collateral_pledge` / `record_lien_release` (aliases backed by `creditAliasInvoke`) | `src/farmbench/tools/registry/finance-credit.ts#creditAliasInvoke` |
| Reachable | A real loan/collateral id | `src/farmbench/engine/lender.ts#recordCollateralPledge` (`:630`) |
| Executed | Pledge and release markers persisted in applications | `lender.ts:630`, `:787` |
| Effective | `pledgedCollateralValueCents` reads only persisted pledges and skips released ids | `src/farmbench/engine/credit.ts:961`; `lat.md/finance.md#Lender covenants and collateral` |
| Observable | `get_credit_status` reports pledge state | `src/farmbench/tools/registry/finance-credit.ts` |
| Settled | Pledge raises operating-line headroom at 60%, never a second NAV asset | `lat.md/scoring.md#NAV and outcomes` |
| Repeatable | Release marker removes the value | `credit.ts:961` |

## Trace and notes

- Pledge value is asset-derived from persisted state; caller collateral values are not an input.
- A pledged lot keeps its inventory NAV unchanged (delta 0) and only raises headroom, so the pledge does not double-count value.

Findings: none.
