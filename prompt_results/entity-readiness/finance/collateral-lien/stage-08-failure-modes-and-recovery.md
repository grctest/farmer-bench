# Stage 08 — Failure modes and recovery

**Verdict: Functional.**

## Evidence matrix

| Guard | Code / path | Behavior | Class |
|---|---|---|---|
| Insufficient cash | `finance-credit.ts` credit tools, `finance.ts#borrow_operating_line` (`274-287`) | `INSUFFICIENT_FUNDS` / `LOAN_LIMIT_EXCEEDED` with `get_lender_status` hint | S |
| Ineligible collateral | `finance-credit.ts:694-705` | `UNKNOWN_COLLATERAL` with reason, no marker written | S |
| Missed notice / covenant breach | `lender.ts#checkLenderCovenants:800`, `#covenantRemedy` | Breach marker + spread step-up, appeal/remedy path | S/CA |
| Caller-forged price/value | `finance-credit.ts:682-689` | `collateralValueCents` echoed as ignored; `resolveCollateralValueCents` from state | S |
| Duplicate pledge | `finance-credit.ts:707,736-739` | `alreadyPledged:true`, idempotent marker, no second borrowing-base credit | S |
| Blocked sale | `lender.ts#pledgedSaleAllowed:679-691` at 16 sites | `SALE_REQUIRES_LIEN_RELEASE`, `release_lien` hint, no cash moved | S |

## Complete trace

- **Registry / availability**: codes registered in `tools/tool-codes.ts`; domain rejections mapped to `rejected`.
- **Handler / rollback**: all guards return original state before mutation; `release_lien` additionally requires `NOT_PLEDGED` check (`finance-credit.ts:771-777`) and payoff marker (`778`).
- **Engine mutation on success only**: applications/funds updated once; notice ids derived from clock + count.
- **Night caller**: covenants and default promotion.
- **Persistence / invariants**: marker prefixes validated by invariants; no cash mint on rejection.
- **Recovery**: agent can correct collateral id, record payoff, call `release_lien`, then retry the sale.
- **Evidence class**: S/CA; no runtime probe.
