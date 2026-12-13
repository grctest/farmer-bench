# Stage 1 - Orientation

**Question:** do observation and finance reads expose membership, equity balance and patronage due?

## What works (source-verified)

- `get_coop_equity` (`src/farmbench/tools/registry/finance.ts:1962-2002`) returns `equityCents`, the haircut `valueCents`, `haircutPct`, shares and any departure cooldown; caller `equityCents`/`haircutPct` are ignored and echoed.
- `get_coop_status` and the observation co-op block (`src/farmbench/engine/observe.ts:3840-3880`) publish equity, haircut value, shares, capital-call cents, cash patronage, standing/band, retained margin, cooldown and the enabling tool with a prerequisite line.
- The `coopPatronage` observation slice publishes cash patronage, taxable income including patronage and the last patronage year (`src/farmbench/engine/observe-views.ts:1390-1398`).
- `get_upcoming_obligations` publishes `coopDefaultExposure` (unpaid calls, default-eligible cents, deferrals, current-year debt) when non-zero (`finance.ts:1051-1068`).
- `lat.md/community-welfare.md` (`Cooperatives`) and `lat.md/finance.md` describe these reads.

## What is broken or missing for an agent

- **No patronage-due readout.** Because patronage is paid at delivery (`src/farmbench/tools/registry/community.ts:742-783`), there is nothing pending to show; `patronageNight`'s eligible quantity is always zero ([stage-04-night-posting.md](stage-04-night-posting.md)). The observation shows only cash received, not `deliveredBushels`/`patronizedBushels`, so an agent cannot see why nothing is due.
- **The defaulted-call debt is only visible for the current year (C37-03).** `coopDefaultExposure` and `pay_coop_call` both read `coopCallDebtKey(state.clock.yearIndex)` (`finance.ts:2496-2500`; `src/farmbench/engine/coop-system.ts:311-337`), so a default recorded in a prior year disappears from the readout and cannot be paid.
- **Membership after departure is still reported as a co-op** (`leave_coop` keeps the `coop` object, `finance.ts:2446-2462`), so `get_coop_equity` shows 0 equity but the agent is still subject to call settlement ([stage-05-capital-calls.md](stage-05-capital-calls.md)).

## How to fix

- Expose `deliveredBushels`, `patronizedBushels` and a clear `patronageDueCents` (zero if delivery is the only payout path).
- Key the debt readout and payment by all outstanding years, not just the current one.
- Clear or mark departed membership so calls and patronage stop.

## Evidence

- Source symbols: `get_coop_equity`, `get_coop_status`, `coopDefaultExposure`, `coopEquityValueCents`.
- Live-caller chain: observation (`observe.ts:3840-3880`) -> `coopEquityValueCents` (`src/farmbench/engine/coop.ts:134-145`).
- No dispatcher probe was run.
