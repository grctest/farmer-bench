# Stage 1 — Orientation

The agent needs to see co-op membership, equity balance, haircut value and patronage due before deciding how much grain to deliver. Current observation exposes equity, shares, capital calls, cash patronage and taxable income, but there is no projection of patronage still due and no failure-pending marker.

## What works

- `get_coop_status` (`src/farmbench/tools/registry/observe.ts:1222-1241`) returns `equityCents`, the haircut-applied `equityValueCents`, `haircutPct`, `membershipShares`, `cashPatronageCents`, `capitalCallCents` and `lastPatronageYearIndex`. It is registered through `observeToolEntries` (`src/farmbench/tools/registry.ts:155`-area). [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- `buildObservation` exposes a `coop` slice (`src/farmbench/engine/observe.ts:881,1218,1292-1302`) with equity, shares, capital calls and optional cash patronage.
- A dedicated `coopPatronage` slice was added: `src/farmbench/engine/observe.ts:757-763` declares `cashPatronageCents`, `taxableIncomeCents`, `lastPatronageYearIndex` and `enablingTool`; it is populated in `src/farmbench/engine/observe-views.ts:753-760` from state and `taxableIncomeIncludingPatronageCents(state)`. This closes v1's "patronage is invisible" gap in large part.
- `get_coop_equity` (`src/farmbench/tools/registry/finance.ts:1171-1204`) reports the haircut-applied value using state equity by default.

## What is broken or missing for an AI agent

- No `patronageDueCents` or eligible-volume quote: the eligibility basis is the ledger `crop_sales + livestock_sales` balance at `src/farmbench/engine/finance/transfers-night.ts:54-58`, but observation publishes neither the balance nor the 0.5% rate (`coopPatronageCents(eligibleCents, 0.005)` at `:59`). The agent cannot decide whether to deliver more before the day-365 cutoff.
- No `failurePending` view: `record_coop_failure` writes a `coop_failure:<year>` application (`src/farmbench/tools/registry/finance.ts:1473+`) that `writeDownCoopFailure` only consumes at Night (`src/farmbench/engine/coop-system.ts:163-171`); no read surfaces the marker.
- The observation slice's `enablingTool: 'get_coop_status'` (`observe-views.ts:759`) points to another read, not to a delivery action; there is no co-op delivery tool (stage 7).

## How to fix

1. Add `patronageDueCents` and `eligibleSalesCents` to the `coopPatronage` slice, derived from the same ledger balances and rate used at `transfers-night.ts:54-59`.
2. Add `failurePending` from `programsState.applications` with `enablingTool` for `record_coop_failure`/the Night sweep.
3. Point the slice at a real delivery action once one exists (F-06 in findings). [[lat.md/tool-catalog#Tool catalog#Observation and memory]]

## Evidence

`observe.ts:757-763,881,1218,1292-1302`; `observe-views.ts:753-760`; `observe.ts (tools):1222-1241`; `finance.ts (tools):1171-1204,1473+`; `transfers-night.ts:42-59`; `coop-system.ts:163-171`; `registry.ts:146,155`. Source-verified; `--seed 1` probe aborted on EIO. [[lat.md/community-welfare#Community and welfare#Cooperatives]]
