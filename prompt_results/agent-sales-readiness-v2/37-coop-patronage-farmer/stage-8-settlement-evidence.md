# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show value landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Delivery pays cash patronage | `community.ts:730-748` posts `cash / coop_patronage` | source-verified |
| Delivery allocates equity | `community.ts:749-766` posts `coop_equity / coop_patronage` | source-verified |
| Equity is haircut in NAV | `scoring.ts:176-177` | source-verified |
| Standing moves | `community.ts:768-818` updates co-op counterparty and neighbour standing | source-verified |
| Capital call moves cash | `coop-system.ts:413-459` | source-verified |
| Failure reduces NAV | `coop-system.ts:489-538` + `scoring.ts:176-177` | source-verified |
| Year-end distribution | unreachable (F37-01) | source-verified |
| 365-day runtime outcome | not executed in this audit | not re-probed |

## Trace

The economic chain is:

1. `join_coop` - cash 100,000c per share into `coop_equity`; NAV includes 85% of it.
2. `deliver_to_coop` - spot sale cash plus 5c/bu patronage split; half cash, half equity; standing updated.
3. Day 30 - engine issues a 10% call; day 44 - cash is taken into equity (or deferred/defaulted).
4. Day 365 - failure write-down if a call defaulted; patronageNight sweep (dead branch).

## Result

Partial. Cash, equity, NAV haircut, calls, defaults and failure are all real mutations. The year-end distribution and retained margin are not. Nothing here mints money: every equity leg has a matching ledger leg and the invariant hub cross-checks state equity against the ledger. No fixed-seed run was executed, so the net seasonal cash effect is **not re-probed**.
