# Stage 5 — Covenant check

`checkLenderCovenants` must evaluate breaches on live state and NAV during the season; this stage verifies the Night wiring, the inputs, and their writers.

## Intent (docs)

`lat.md/finance.md#Lender covenants and collateral` says seven named covenants are checked on day 306 with published thresholds; `lat.md/finance-night.md` sequences the lending pass.

## Source-verified chain

- Caller: `src/farmbench/engine/finance-system.ts:144` calls `covenantsNight(next, ctx)` in the fixed Night order; `src/farmbench/engine/finance/lending-night.ts#covenantsNight:147-163` calls `checkLenderCovenants(checked, clock, computeNav(checked).total)` — NAV is computed from live state on every Night.
- Gate: `src/farmbench/engine/lender.ts#checkLenderCovenants:795-803` returns `state` unchanged only when `clock.day < COVENANT_CHECK_DAY` (306). **There is no filed-package gate any more**, so an unfiled package can no longer silently skip checks. This makes the `file_lender_package` description at `finance-credit.ts:491` stale (F2).
- Inputs: `lender.ts#covenantInputsFromState:752-785` derives working capital, debt, NAV, current ratio from `finance.cashCents` plus ledger balances, insurance via `cropPolicyActiveFor`, and three markers. `covenantResults:330-387` evaluates all seven rows.
- Marker writers now exist: `capex_cents` ← `credit.ts#withCovenantCapex:800-817` ← `tools/registry/machinery.ts:1308` (`buy_machine` only); `new_debt_without_consent` ← `finance.ts:319` (`borrow_operating_line`, unless published consent conditions hold at `:293-306`); `collateral_sold_without_consent` ← `withCovenantMarker` in the blocked-sale branches of `markets.ts:568`, `leases.ts:760`, `machinery.ts:1525`, `structures.ts:180`, `logistics.ts:1376`, `markets-specialty.ts:985`.

## Verdict

**Mostly functional.** Check is live on every Night from day 306 with real NAV. Partial coverage: capex only from `buy_machine` (F4), and the collateral-sale marker is written on *refused* sales (F3). `min_current_ratio`/`max_debt_to_nav` can produce `Infinity` when liabilities/NAV are zero (F6).
