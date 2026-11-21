# Stage 2 — Co-op membership, equity and capital calls

**Question:** can the agent join a co-op, track equity/calls, receive patronage, pay direct or scheduled calls, suffer failure, and see all of it in NAV/payables?

## Intended behavior (design docs)

`lat.md/community-welfare.md#Cooperatives` states that co-op membership provides patronage, equity, capital calls and failure exposure, pinning `PATRONAGE_CASH_PCT`, `coopEquityValueCents`, `capitalCallCents`, `settleDueCoopCapitalCalls` and `writeDownCoopFailure`. Equity enters NAV at a published illiquidity haircut (`src/farmbench/engine/coop.ts:15`, `:93`; `src/farmbench/engine/scoring.ts:71-72`). Patronage settles in the Night transfers pass (`lat.md/finance-night.md#Transfers and compliance`).

## What works now

All six co-op tools are real mutations, not notices (P2):

| Tool | Mutation (seed-1 probe P2) | Verdict |
|---|---|---|
| `join_coop {shares:1}` | Ledger `coop_equity` +100,000 / cash −100,000; `coop.equityCents` +100,000; NAV −15,000 (15% haircut applied immediately) | Works (`src/farmbench/tools/registry/finance.ts:1179`, `:1228`; `src/farmbench/engine/coop.ts:15`) |
| `get_coop_equity` / `get_coop_status` | Value at haircut, shares, patronage, `capitalCallCents` | Works (`finance.ts:1140`; `observe.ts:1240`) |
| `coop_capital_call {callPct:0.1}` | Cash −10,000, `coop_equity` +10,000, `equityCents` +10,000, `capitalCallCents` +10,000; NAV −1,500 | **FIXED since v1** (`finance.ts:1319`) |
| `schedule_coop_capital_call {callPct:0.1}` | Creates a `COOP_CAPITAL_CALL_KIND` scheduled item; Night sweep debits cash, credits equity and clears the item; NAV falls by only the 15% haircut | **FIXED since v1** (`finance.ts:1337`; `src/farmbench/engine/coop-system.ts:45-111`) |
| `record_coop_failure` | Writes `coop_failure:<year>`; Night sweep zeroes `equityCents`, clears the whole `coop_equity` ledger asset and files `COOP_FAILURE` | **FIXED since v1** (`finance.ts:1420`; `coop-system.ts:113-184`) |
| `leave_coop` | `coopDeparture` forfeits allocated equity through a balanced `losses`/`coop_equity` posting | Works (`finance.ts:1457-1490`) |

P2 trace: `BASE NAV 27,486,000` → `JOIN 27,471,000` (−15,000) → `CALL 27,469,500` (−1,500) → scheduled call settled at Night with `equity 110,000→121,000`, `capitalCallCents 10,000→21,000`, `COOP_CAPITAL_CALL` notice → `record_coop_failure` + Night `equity 121,000→0`, `coop_equity ledger 121,000→0`, `COOP_FAILURE` notice. The Night calls are wired through `src/farmbench/engine/finance/lending-night.ts:81-82`.

Patronage still works as designed: `patronageNight` runs once on day 365 and splits 0.5% of cumulative `crop_sales`+`livestock_sales` 50/50 into cash and equity (`src/farmbench/engine/finance/transfers-night.ts:28-90`; `src/farmbench/engine/coop.ts:12`). Note the parameter is named `netIncomeCents` but is fed gross sales — functional, mildly misleading docs.

## What is broken or missing now

- All three v1 co-op blockers are FIXED; no new co-op defect was reproduced. In particular, the shared brief's "night-path co-op failure only updates `capitalCallCents`" note is **contradicted by current code**: `settleDueCoopCapitalCalls` credits `equityCents: coop.equityCents + callCents` (`coop-system.ts:93`) and `writeDownCoopFailure` zeroes `equityCents` and the ledger asset (`coop-system.ts:138-161`, `:181`); P2 confirms both.
- **Design caveat (CH-16 context):** joining immediately costs 15% of the share price in NAV because `coopEquityValueCents` applies the haircut at once (`coop.ts:15`, `:93`). With gross-sales patronage of 0.5%/yr, a 100,000¢ share needs 3,000,000¢ of annual eligible sales just to recover the haircut; the opening fixed costs make that hard (see stage 7).
- `capitalCallCents` is a cumulative call tracker that is **not** reset by `writeDownCoopFailure` (P2 leaves it at 21,000). It is not a NAV input (`scoring.ts:71-72`), so this is informational, not a value leak.
- `schedule_coop_capital_call` checks cash at booking time but does not re-check at Night; `settleDueCoopCapitalCalls` posts the ledger without an `INSUFFICIENT_FUNDS` guard (`coop-system.ts:60-78`). A call that becomes unaffordable overnight can drive cash negative; no probe reproduced this because the opening cash is large.

## Exact fixes

1. Keep the current equity credits (`finance.ts:1319`, `coop-system.ts:93`) and failure ledger clear (`coop-system.ts:138-161`); add a regression asserting `NAV_after = NAV_before − round(callCents × 0.15)` for both direct and Night paths (the implementation-status doc already references these fixes; keep the tests).
2. Add an affordability guard in `settleDueCoopCapitalCalls`: if `accountBalanceCents(ledger,'cash') < callCents`, either defer the scheduled item or post the shortfall to `accounts_payable` as the futures path does (`market-system.ts:694-701`), rather than posting negative cash.
3. Document the gross-sales patronage base and 0.5% rate in `lat.md/community-welfare.md#Cooperatives`, and source the rate from the catalog if calibration is desired.
