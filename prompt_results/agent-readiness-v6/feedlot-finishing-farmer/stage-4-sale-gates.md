# Stage 4 - Sale gates

`livestockSaleGate` enforces withdrawal, movement certificate and standstill at the finishing outlet, and `sellLivestockProduct` posts one state-derived cash amount.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | Sale entry `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:401`); gate `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts:405`). |
| Reachable | pass | Gate is the single authoritative check; prerequisites are persisted herd state, not caller labels (`livestock-sale-gate.ts:409-434`). |
| Executed | pass | Gate refusal order is clinical sickness -> arrival standstill -> quarantine -> material-vector -> withdrawal -> certificate (`:436-519+`). |
| Effective | pass | Caller price args are rejected (`PRODUCT_PRICE_ARGS`, `registry-livestock-sales.ts:435-447`); quality/standing args are ignored and reported (`:411-433`). |
| Observable | pass | Gate returns `allowed`, `code`, `reason`, `enablingTool`, `daysRemaining`, and a rich base (`:410-434`). |
| Settled | pass | `weanedHeadPremiumCents` / `weanedHerdNavCents` come from one valuation authority (`livestock-growth.ts:326-333`; `livestock-value.ts:278-291`). |
| Repeatable | pass | Refusals are non-destructive (no cash/head removed before the evasion fine is posted at the end). |

## Full trace

- Public tool / schema: `sellLivestockProduct` (`registry-livestock-sales.ts:401`).
- Handler: `sellLivestockProduct`; gate helper `livestockSaleGate`.
- Engine mutation: inventory removal and cash posting after an allowed gate.
- Scheduler / Night caller: withdrawal and standstill clocks are day-ordinal driven.
- Persisted state / invariants: herd movements, quarantine, procedures, disease, `weanedHead`.
- Observation / alert: gate result surfaced through the sale response.
- Ledger / NAV: sale revenue posts once; `weanedHerdNavCents` is the NAV basis.
- Source symbol: `livestock-sale-gate.ts#livestockSaleGate`, `registry-livestock-sales.ts#sellLivestockProduct`, `livestock-sale-gate.ts#procedureAdjustedSaleCents`.
- Evidence class: source-verified for the gate ordering and caller-arg rejection; the full cash-posting tail was not read line by line.

## Notes

- The gate reads persisted flags only; caller-supplied `grade`, `antibioticScreenPositive`, `milkHoldDays`, etc. are ignored (`registry-livestock-sales.ts:411-433`), so a caller label cannot bypass a gate.
- Residual defense-in-depth gap in the weaned-premium valuation is tracked as F103-N2.
