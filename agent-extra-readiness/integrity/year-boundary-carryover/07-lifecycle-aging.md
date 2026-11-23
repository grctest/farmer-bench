# Stage 7 — Lifecycle aging

## Question

Does `financialLifecyclesNight` carry calendar-keyed lifecycle records across day 365 and settle them at the right time?

## Intended contract (docs)

`lat.md/finance-night.md#Lifecycle and household` (lines 7–11): "`financialLifecyclesNight` ... run[s] first" and advances financial lifecycles. `lat.md/finance.md#Lifecycles and reports` (lines 37–40): "Expiry and settlement advance automatically." `lat.md/finance.md#Night settlement` (lines 13–17) fixes Night subsystem order as hash order, so aging must be deterministic across years. `lat.md/testing-readiness.md#Stress horizons and comparability` lumps upkeep/carry-over ages together as resetting, so this stage checks whether that warning applies to the finance lifecycle family too.

## What works

- `financialLifecyclesNight` is live and correctly composed: `src/farmbench/engine/finance/lifecycle-night.ts:25-34` calls `advanceFinancialLifecycles(state, ctx.clock, ...)`; its Night caller is in the fixed finance system order (`finance-system.ts#createFinanceSystem`, documented at `lat.md/finance.md#Night settlement`). This is a genuine state mutation path, not a notice.
- Lifecycle expiries are keyed to `(yearIndex, day)`, not a bare crop-year day. `optionExpired` (`options.ts:260-269`) uses `yearIndex > expiresYearIndex || (yearIndex === expiresYearIndex && day >= expiresDay)`; `ecosystemRecordExpired` (`ecosystem-markets.ts:235-247`) and negotiation expiry (`negotiation.ts:244-252`) use the same shape.
- The lifecycle probe proves cross-year carry on `--seed 1` state: an option expiring at `0:360` was still `open` at `0:359` (`settledOptionIds: []`), and at `1:5` (11 true days later) `advanceFinancialLifecycles` returned `settledOptionIds: ['OPT-BOUNDARY']`, status `expired`, notice `OPTION_AUTO_SETTLED`. Calling the public `financialLifecyclesNight` with the same post-boundary clock produced the same `expired` state.
- Settlement posts real ledger entries and cash (`financial-lifecycle.ts:88-124` for option/settlement flows, `:371-380` for cash sync), so this family satisfies the "real state mutation and settlement" test.

## What is broken or missing for an AI agent

- The finance lifecycle family works, but it is a narrow exception: none of these helpers uses `core/calendar.ts#absoluteRunDay`; they re-implement `(yearIndex, day)` comparison locally. That is correct today but duplicates the canonical conversion and could drift if the crop-year length changes.
- The agent has no read tool that surfaces lifecycle ages/expiries as a delta across the boundary. The end-to-end probe's `lifecycleSnapshot` found `optionPositions: 0`, `ecosystemRecords: 0`, `negotiationSessions: 0`, `landAuctionLots: 0` in a plain seed-1 opening, and no lifecycle notice codes — so a normal farmer has nothing to observe unless it creates these records.
- `lat.md/testing-readiness.md#Stress horizons and comparability` says "Carry-over and upkeep ages are keyed to crop-year day and reset at the year boundary." That is true of the scheduler carry-over family (stages 2–6) but **false** for `financialLifecyclesNight`; the doc conflates two different keying schemes and should be split.

## Fix

1. Have the lifecycle expiry helpers call `absoluteRunDay(yearIndex, day)` from `core/calendar.ts` instead of reimplementing the ordinal comparison, so all aging shares one canonical coordinate.
2. Add a read-only lifecycle view (expired/settled ids, notice codes, next expiry absolute day) to the observation or an observability tool so an agent can verify carry after a sleep.
3. Split `lat.md/testing-readiness.md#Stress horizons and comparability` into "scheduler carry-over resets" (confirmed) and "finance lifecycle carries" (confirmed).

## Evidence citations

`finance/lifecycle-night.ts:25-34`; `financial-lifecycle.ts:53-395`; `options.ts:260-269`; `ecosystem-markets.ts:235-247`; `negotiation.ts:244-252`; `lease-engine.ts:892,1160`; probe `lifecycle.ts` (`expiredAtDay359: false`, `expiredAtYear1Day5: true`, `post.settledOptionIds`, `noticeCodes: ['OPTION_AUTO_SETTLED']`, `viaFinancialLifecyclesNight.status: 'expired'`), `e2e.ts` `lifecycleSnapshot`.
