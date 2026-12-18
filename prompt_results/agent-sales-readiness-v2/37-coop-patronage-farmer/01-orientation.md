# Stage 1 - Orientation: can the agent see membership, equity and patronage due?

**Question:** do observation and finance reads expose membership, equity balance and patronage due?

**Stage verdict: PASS WITH FINDINGS.** Membership and equity are readable from three independent
surfaces and the haircut is disclosed. Remaining patronage due is not readable anywhere, and the
observation's "next action" hints are wrong in three member states.

## What the docs promise

- `lat.md/marketing-channels.md` - "co-op membership, deliveries and patronage distributions".
- `lat.md/community-welfare.md#Cooperatives` - "Coop membership provides patronage, equity,
  capital calls, and failure exposure"; `PATRONAGE_CASH_PCT` splits patronage, `coopEquityValueCents`
  values holdings, `capitalCallCents` sizes calls, `settleDueCoopCapitalCalls` and
  `writeDownCoopFailure` settle them.
- `lat.md/finance.md#Night settlement` - `coopDefaultExposure` is "a read-only view of outstanding
  call ids, unpaid cents, default-eligible cents, the maximum deferral count and the recoverable debt".

## What the code actually does (source-verified)

| Read surface | Symbol | Returns |
|---|---|---|
| `get_coop_status` | `src/farmbench/tools/registry/observe.ts:1539` | equity, haircut value, haircut %, shares, cash patronage, **cumulative paid** `capitalCallCents`, `lastPatronageYearIndex` |
| `get_coop_equity` | `src/farmbench/tools/registry/finance.ts:2083` | value, equity, haircut, shares, departure cooldown |
| Observation `coop` block | `src/farmbench/engine/observe.ts:4540-4581` | equity, value, shares, cumulative call, cash patronage, standing/band, enabling tool + prerequisite, `communityTermsMultiplier`, `retainedMarginCents`, cooldown |
| Sales slice `coopPatronage` | `src/farmbench/engine/observe-views.ts:1823-1831` | cash patronage, `taxableIncomeCents`, last patronage year, enabling tool |
| Payable wall | `get_upcoming_obligations` via `src/farmbench/engine/finance/obligations-night.ts:55,126-145` | scheduled `coop_capital_call` items and payable markers |
| Counterparty standing | `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:442`) | persisted `counterpartyStanding` map (co-op buyer key included after a delivery) |

The equity/haircut chain is live: `coopEquityValueCents` (`src/farmbench/engine/coop.ts:129`) is
called by `observe.ts:4561`, `observe.ts:1553`, `finance.ts:2095`, `community.ts:872` and the NAV
pricer (`scoring.ts:305`).

A `--seed 1` probe after `join_coop {shares:1}` observed cash `9,900,000 -> equity 100,000`,
NAV `22,511,000 -> 22,496,000`, co-op NAV bucket `85,000`, and `get_coop_status` returned
`{"equityCents":100000,"equityValueCents":85000,"haircutPct":0.15,"membershipShares":1,
"cashPatronageCents":0,"capitalCallCents":0}`.

## Findings

### O1 [Medium] No surface exposes remaining patronage due
`deliveredBushels` / `patronizedBushels` (`src/farmbench/engine/state/types.ts:245-248`) are never
published to the agent. The observation's `retainedMarginCents`
(`src/farmbench/engine/observe.ts:4575-4578`) is `deliveredBushels x COOP_PATRONAGE_CENTS_PER_BU` -
the *total* patronage at the published rate, including bushels already paid at delivery - so it is
neither a retained margin nor a remaining amount. The `coopPatronage` slice's
`taxableIncomeCents` (`observe-views.ts:1827`) is the lifetime `coop_patronage` account balance
(`transfers-night.ts#taxableIncomeIncludingPatronageCents` has no year filter), not the year's
taxable income its name implies.
**Fix:** publish `deliveredBushels`, `patronizedBushels` and `patronageDueCents =
max(0, delivered - patronized) x COOP_PATRONAGE_CENTS_PER_BU` on `get_coop_status` and the
observation block; rename `retainedMarginCents` to `patronageAtPublishedRateCents` or remove it;
make `taxableIncomeCents` year-scoped with `taxYearIncomeCents(state)`.

### O2 [Medium] Observation "next action" hints point at the wrong tool in three states
`src/farmbench/engine/observe.ts:4536-4557`:
- while `cooldownDaysRemaining > 0` it recommends `join_coop`, which the dispatcher refuses with
  `COOP_REJOIN_COOLDOWN` (probed: `enablingTool: get_coop_equity`, 30 days remaining);
- with an outstanding scheduled call it recommends `schedule_coop_capital_call`, which returns
  `CALL_ALREADY_SCHEDULED`; the useful action is `coop_capital_call` (pay) or `pay_coop_call`
  (after a default);
- `defaulted` is true for *any* historical `coop_call_default:` marker, and neither
  `pay_coop_call` nor `settleDefaultedCoopCallPayables` removes the marker, so after a debt is paid
  the observation keeps saying "pay the defaulted co-op call" while `pay_coop_call` returns
  `NO_DEFAULT` (test `tests/unit/engine/coop-call-default-debt.test.ts:212-213` asserts that code).

**Fix:** derive `defaulted` from `coopDefaultExposure(state).debtCents > 0`; recommend
`coop_capital_call` when a call is outstanding and affordable, `pay_coop_call` only for real debt;
during cooldown recommend `get_coop_equity`/waiting, not `join_coop`.

### O3 [Low] `get_coop_equity` advertises ignored args its own schema rejects
Its description (`finance.ts:2088`) promises "Caller equityCents and haircutPct are ignored and
reported in ignoredArgs", and the handler builds that echo (`finance.ts:2091-2093`), but the
provider schema does not declare either key. Probed: `get_coop_equity {equityCents: 999999,
haircutPct: 0}` -> `VALIDATION_ERROR` with two "must NOT have additional properties" issues, so the
`ignoredArgs` branch is unreachable.
**Fix:** add both keys as optional provider arguments (then echo them), or drop the promise from the
description and the dead echo code.

### O4 [Low] `communityTermsMultiplier` is not the co-op's terms multiplier
`observe.ts:4571` calls `communityStandingNavHint(state)`, which is
`communityTermsMultiplier(averageCommunityStanding(state))` (`community.ts:1774-1776`) - an average
over every neighbour - while the label says "state-derived co-op buyer standing multiplier".
**Fix:** pass the `neighbour-coop` standing (the same value the delivery premium gate uses).

### O5 [Low] `get_coop_status` reports paid calls, not call status
`capitalCallCents` is incremented only when a call settles (`coop-system.ts:610`,
`finance.ts:2362`); an outstanding call is invisible there even though the tool description says
"capital-call status". It is only visible through `get_upcoming_obligations`.
**Fix:** add the outstanding `scheduled` call rows (id, due day, amount) to the status payload.

### O6 [Low] Reads return OK zeros without a membership
`get_coop_status` and `get_coop_equity` return `OK` with zero equity and no `enablingTool` when
`extendedSystems.coop` is absent, while `deliver_to_coop` correctly returns `PRECONDITION_FAILED`
with `enablingTool: join_coop` (`community.ts:553-560`).
**Fix:** include `enablingTool: join_coop` (and the membership cost) in the zero-state read.

## Verified working

- **source-verified** All co-op reads are phase `*` and registered (probe: `get_coop_status` and
  `get_coop_equity` available at Night; the other seven co-op tools in M/A/E).
- **source-verified** Equity and its haircut are shown by three surfaces from one pricing helper.
- **runtime-probed** Equity `100,000c` prices at `85,000c` NAV; a 250c equity allocation re-prices
  the bucket to `+213c`.
