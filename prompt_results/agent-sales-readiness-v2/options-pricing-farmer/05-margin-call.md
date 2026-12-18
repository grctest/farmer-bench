# Stage 5 — Margin call

Question: does `optionMarginCallCents` raise a real cash debit for a short position, with `settleOptionPosition` closing it?

## What the docs say

- `lat.md/enterprise-economics.md` (Options and negotiation): long positions post no margin; `optionMarginCents` charges a short `strike × quantity × margin_pct` (the published 15–18% band), while `OPTION_MAINTENANCE_MARGIN_RATE` is 0.2, set above posted margin so a modest adverse move triggers a real margin call. Manual settlement refuses an open short before `optionExpired`; Night settlement is expiry-gated by the same predicate.
- `lat.md/events-markets.md`: short-option margin interest is not modeled; futures get a cure window and forced liquidation.

## What the code does

- `src/farmbench/engine/options.ts#optionMarginCents`: `round(strike × quantity × margin_pct / 100)` for shorts, 0 for longs.
- `#OPTION_MAINTENANCE_MARGIN_RATE = 0.2` and `#optionMaintenanceMarginPct() = 20`.
- `#optionMarginCallCents({position, underlyingPriceCents, maintenancePct})`: 0 unless open short; `max(0, round(underlying × quantity × maintenancePct / 100) - marginCents)`.
- Two live writers post the call:
  - `src/farmbench/engine/market-system.ts#postOptionMarginCalls` (Night tick, after the mark): posts `margin` debit / `cash` credit for `dueCents`, increments `position.marginCents`, emits `OPTION_MARGIN_CALL`.
  - `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` (Night finance pass via `finance/lifecycle-night.ts#financialLifecyclesNight`): the same formula at `max(optionMaintenanceMarginPct(), FUTURES_MAINTENANCE_MARGIN_RATE × 100)` and the same posting. Netting against the updated `marginCents` prevents a double charge.
- Settlement: `src/farmbench/engine/options.ts#settleOptionPosition` plus `#optionSettlementCashFlowCents`; live callers are `advanced-systems.ts#settleOptionTool` and the auto-settlement branch of `advanceFinancialLifecycles` (expiry-gated).

## Probe (function-probed, bun, no simulation)

Short call, strike 500, quantity 10, initial margin `750` (500 × 10 × 15%), maintenance 20%:

| Underlying | Maintenance required | Intrinsic liability | `optionMarginCallCents` | Posted after call |
|---|---|---|---|---|
| 600 | 1200 | 1000 | **450** | 1200 |
| 1000 | 2000 | **5000** | **1250** | 2000 |

Exercising the short at underlying 600 (`exercise: true`): `settlementCashDeltaCents = -1000`, `marginReleaseCents = 750`, `totalCashDeltaCents = -250` (the 520 premium was already received at open).

## Assessment

- **Pass on the literal question**: the call is a real ledger cash debit (`margin` debit / `cash` credit) and `settleOptionPosition` releases the accumulated margin at expiry.
- **Fail on agency (F2)**: `src/farmbench/tools/registry/advanced-systems.ts#optionsTool` sets `enablingTool: 'settle_option'` for the call, but `#settleOptionTool` returns `PRECONDITION_FAILED` for an open short before expiry. The margin notice maps to `get_options` (`src/farmbench/engine/observe-alerts.ts`), a read-only tool. There is a `deposit_futures_margin` tool but no `deposit_option_margin`; the agent has no reachable response.
- **Fail on backstop (F3)**: unlike `market-system.ts#enforceFuturesMaintenance` (deadline, cure days, forced liquidation), `postOptionMarginCalls` posts the full shortfall with no cash check. `src/farmbench/engine/ledger.ts#postLedgerEntry` happily produces negative cash; `finance/lending-night.ts#interestAccrualNight` then sweeps it into the operating line, and `covenantsNight` increments `negativeCashDays` / `insolventDays`, so the farm can be pushed toward `persistent_negative_cash` (`scoring.ts#bankruptcyReason`) by an automatic debit it cannot refuse or cure.
- **Fail on collateral adequacy (F4)**: maintenance is 20% of underlying notional, ignoring moneyness. At underlying 1000 the short owes 5000 intrinsic against 2000 posted (probe above), so expiry settlement can overdraw far beyond margin.
- **Gap (F10)**: the same margin-call authority is implemented twice (market-system and financial-lifecycle); a future rate change in one would double-charge or diverge.
