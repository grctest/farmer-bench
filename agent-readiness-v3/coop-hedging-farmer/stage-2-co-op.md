# Stage 2 — Co-op membership, equity and capital calls

**Question:** can the agent join a co-op, track equity/calls, receive patronage, pay direct or scheduled calls, suffer failure, leave, and see all of it in NAV/payables?

## Intended behavior (design docs)

`lat.md/community-welfare.md#Cooperatives` states that membership provides patronage, equity, capital calls and failure exposure, pinning `PATRONAGE_CASH_PCT`, `coopEquityValueCents`, `capitalCallCents`, `settleDueCoopCapitalCalls` and `writeDownCoopFailure`. Equity enters NAV at a published illiquidity haircut (`src/farmbench/engine/coop.ts:12`, `:93`; `src/farmbench/engine/scoring.ts:84`). Patronage settles in the Night transfers pass (`lat.md/finance-night.md#Transfers and compliance`, `src/farmbench/engine/finance/transfers-night.ts:19`).

## What works now (seed 1, probe B)

All six co-op tools are real mutations with invariants clean at every checkpoint:

| Tool | Mutation (probe B) | Verdict |
|---|---|---|
| `join_coop {shares:1}` (`finance.ts:1419`) | cash −100,000; `coop_equity` +100,000; `equityCents` 100,000; NAV −15,000 (15% haircut) | Works |
| `get_coop_equity` / `get_coop_status` (`finance.ts:1380`, `observe.ts:1219`) | value at haircut, shares, patronage, `capitalCallCents` | Works |
| `coop_capital_call {callPct:0.1}` (`finance.ts:1489`) | cash −10,000; `coop_equity` +10,000; `equityCents` 110,000; `capitalCallCents` 10,000; NAV −1,500 | **FIXED (CH-1)** |
| `schedule_coop_capital_call {callPct:0.1}` (`finance.ts:1577`) | creates `COOP_CAPITAL_CALL_KIND` item (`coop-system.ts:21`); Night sweep settles it: `equityCents` 110,000→121,000, `capitalCallCents` 10,000→21,000, `COOP_CAPITAL_CALL` notice, scheduled item cleared | **FIXED (CH-3)** |
| `record_coop_failure` (`finance.ts:1660`) | writes `coop_failure:0` (`coop-system.ts:24`); Night `writeDownCoopFailure` (`coop-system.ts:114`) zeroes `equityCents` 121,000→0, clears `coop_equity` ledger 121,000→0, files `COOP_FAILURE` | **FIXED (CH-2)** |
| `leave_coop` (`finance.ts:1697`) | `coopDeparture` (`coop.ts:121`) forfeits equity through a balanced posting; shares 1→0 | Works |

Probe B trace: `BASE NAV 26,586,000` → `JOIN 26,571,000` (−15,000) → `CALL 26,569,500` (−1,500) → Night call settled → `record_coop_failure` + Night → equity/ledger 0 → `leave_coop`. `assertStateInvariants` passed after every step. Night wiring runs through `src/farmbench/engine/finance/lending-night.ts` calling `settleDueCoopCapitalCalls` (`coop-system.ts:45`) and `writeDownCoopFailure` (`:114`). Equity is read into NAV at `src/farmbench/engine/scoring.ts:84`.

Patronage is reachable and functional: `patronageNight` (`transfers-night.ts:19`) fires once on day 365 when a co-op seam exists, splits `PATRONAGE_CASH_PCT = 0.5` of eligible sales 50/50 into cash and equity (`src/farmbench/engine/coop.ts:12`, `coop-system.ts:8`). Observation publishes the joined co-op view (`observe.ts:1181`).

## What is broken or missing now

- **Design caveat (CH-16 context):** `coopEquityValueCents` applies the 15% haircut immediately (`coop.ts:93`), so joining is instantly NAV-negative by 15% of the share price. With patronage at 0.5% of gross sales booked once a year, a 100,000¢ share needs 3,000,000¢ of annual eligible sales just to recover the haircut; uncalibrated yields make that hard (stage 7).
- `capitalCallCents` is a cumulative tracker that `writeDownCoopFailure` does not reset (probe B left it at 21,000 after failure). It is not a NAV input (`scoring.ts:84`), so this is informational, not a value leak.
- `schedule_coop_capital_call` checks affordability at booking but `settleDueCoopCapitalCalls` posts at Night without an `INSUFFICIENT_FUNDS` guard (`coop-system.ts:60-78`). A call that becomes unaffordable overnight can push cash negative; probe B had ample cash so this was not reproduced. Advisory.
- The shared brief's v2 note that "night-path co-op failure only updates `capitalCallCents`" is contradicted by current code and by probe B; treated as **FIXED**.

## Exact fixes

1. Keep the current equity credits (`finance.ts:1489`, `coop-system.ts:93`) and failure ledger clear (`coop-system.ts:114-181`); retain regressions asserting `NAV_after = NAV_before − round(callCents × 0.15)` on both direct and Night paths.
2. Add an affordability guard in `settleDueCoopCapitalCalls`: if `accountBalanceCents(ledger,'cash') < callCents`, defer the scheduled item or book the shortfall to `accounts_payable` as the futures path does (`src/farmbench/engine/market-system.ts` settlement helper), rather than posting negative cash.
3. Document the gross-sales patronage base and 0.5% rate in `lat.md/community-welfare.md#Cooperatives` (the parameter is named `netIncomeCents` but is fed gross sales, which is functional but misleading).
4. Reset or date-stamp `capitalCallCents` on failure if any consumer is meant to read it as current-year calls; today it is only an informational cumulative counter.
