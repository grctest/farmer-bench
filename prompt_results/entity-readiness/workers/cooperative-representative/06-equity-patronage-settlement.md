# Stage 6 — Payroll analogue: equity, patronage and settlement

**Verdict:** Partially functional · **Evidence class:** source-verified · **Runtime probe:** not performed

## Scope

Verify `coopEquityValueCents` is computed from persisted equity and included in NAV and `scoreFarmRun`; patronage is distributed at `PATRONAGE_CASH_PCT` through `postLedgerEntry`; equity cannot be minted twice; patronage matches delivered volume; cash and receivables settle once.

## Evidence matrix

| Gate | Public tool / action | Registration / schema | Handler | Engine mutation | Night / scheduler | Persisted state / invariants | Observation / alert | Ledger / NAV / scoring | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Membership equity | `join_coop` | phase `M/A/E` | `membershipShareCents(shares)`; `ALREADY_MEMBER` check (`registry/finance.ts:2241-2352`) | `coop_equity` debit, `cash` credit; shares +1 | none | `extendedSystems.coop.equityCents`, `membershipShares` | `get_coop_equity` | ledger; `assertCoopState` requires equality | source-verified |
| Equity value | `get_coop_equity`, `get_coop_status` | phase `*` | `coopEquityValueCents(equity, 0.15)` (`coop.ts:123-137`) | none | - | - | both tools | NAV bucket `coopEquity` via pricer (`scoring.ts:328-329`) | source-verified |
| Patronage accrual | `deliver_to_coop` | phase `M/A/E` | records `deliveredBushels += conformingBushels` (`registry/community.ts:836-837`), no cash at delivery | extends `extendedSystems.coop` | - | delivered bushels | `patronagePendingCents` in response | none at delivery | source-verified |
| Patronage payout | none (engine) | `patronageNight` (`transfers-night.ts:78-197`) | day 365, coop present, once per year, `delivered − patronized` × 5 c/bu, 50/50 split | cash + allocated equity; increments `cashPatronageCents`, `patronizedBushels`, `lastPatronageYearIndex` | `finance-system.ts:167` (before tax audit on day 365) | `coop.lastPatronageYearIndex`, ledger once keys `settlement:coop-patronage-*` | `COOP_PATRONAGE` notice | `cash`/`coop_patronage` and `coop_equity`/`coop_patronage` postings | source-verified |
| No double mint | `invariants` | - | `assertCoopState` (`invariants.ts:321-360`) | - | Night close / validateAlways | `coop_equity` ledger == equity; `patronized ≤ delivered`; one `COOP_PATRONAGE` per year | - | - | source-verified |
| NAV and score | `scoreFarmRun` | - | `pricers.coopEquity` = `coopEquityValueCents(equity)` (`scoring.ts:328-329`) | - | - | - | `scoreFarmRun.breakdown.coopEquity` | holding basis at haircut (`coop: 1` in forced liquidation, `scoring.ts:1176`) | source-verified |
| Exit forfeiture | `leave_coop` | `M/A/E` | `coopDeparture` forfeits all equity (`coop.ts:164-175`) | `losses` debit / `coop_equity` credit; shares 0 | - | `leftYearIndex/leftDay` | - | ledger | source-verified |

## Findings

- Equity, haircut and NAV/scoring wiring are real and reconciled by the invariant hub.
- Patronage is paid once per year at 50% cash / 50% equity, once-keyed and taxed on receipt.
- **Defects:** patronage can be earned by a departed/failed member because the delivery and payout gates do not require an active membership (COOP-C2); an early-paid call can be reissued (COOP-H6); `join_coop` posts the ledger before the duplicate check (COOP-L3, no state leak).
- Patronage matches delivered conforming bushels; there is no double count for the ordinary member path.
