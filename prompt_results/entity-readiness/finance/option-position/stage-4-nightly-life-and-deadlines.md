# Stage 4 — Nightly life and deadlines

**Scope.** Verify the instrument's nightly/annual lifecycle (accrual, margin, premium decay, notice
and payment days) runs in `src/farmbench/engine/finance/` or the relevant system, with a specific
deadline and a non-destructive missed-deadline path.

**Outcome:** functional. Options are marked nightly, short margin is called nightly, and an expired
option is auto-settled once at the Night of `expiresDay`; no path strands a position.

## Evidence matrix

| Lifecycle leg | Source symbol | Caller | Result | Evidence class |
|---|---|---|---|---|
| Nightly mark | `market-system.ts#markOptionsToMarket` → `optionNightMark` / `optionMarkOf` | `createMarketSystem` night branch (line 578) | persists `markValueCents`, `markPriceCents`, `markYearIndex`, `markDay`, `pnlCents`, `marginFloorCents` | source-verified |
| Nightly short margin | `market-system.ts#postOptionMarginCalls` → `optionMarginCallCents` (20%) | `createMarketSystem` night branch (line 579) | posts `margin`/`cash`, increments `marginCents`, `OPTION_MARGIN_CALL` notice | source-verified |
| Expiry auto-settlement | `financial-lifecycle.ts#advanceFinancialLifecycles` → `optionExpired`, `optionInTheMoney`, `settleOptionPosition`, `optionSettlementCashFlowCents` | `finance/lifecycle-night.ts#financialLifecyclesNight` ← `createFinanceSystem` (night only, line 158) | settles once, releases short margin, `OPTION_AUTO_SETTLED` notice | source-verified |
| Notices | stable ids `NOTICE-OPTION-SETTLED-<id>`, `NOTICE-OPTION-MARGIN-<id>-<day>`; envelope dedupes by id | same passes | idempotent across retries | source-verified |
| Deadline | `OptionsPositionState.expiresDay/expiresYearIndex`, `optionExpired` (`day >= expiresDay`) | Night settle + `settle_option` | expiry date is the single deadline | source-verified |
| Missed-deadline path | Night auto-settles at expiry with in-the-money exercise | `advanceFinancialLifecycles` | non-destructive: no penalty, position closed, cash posted once | source-verified |
| Monthly/annual | no separate accrual; premium is paid at open and never re-charged (`optionSettlementCashFlowCents` returns 0 for expiry) | — | no double charge | source-verified |
| NAV alignment | `market-system.ts#optionMarkOf` / `#nightlyPositionMarks` / `openPositionMarkToMarketCents` | `computeNav` (`scoring.ts`) | mark feeds NAV; see F-01 for value error | source-verified |

## Complete trace — nightly loop

1. **Tick order.** `tick.ts#CANONICAL_SYSTEM_ORDER` runs `markets` before `finance`.
2. **Markets Night** (`market-system.ts#createMarketSystem`): when `clock.phase === 'night'` it runs
   `markOptionsToMarket`, then `postOptionMarginCalls`. Both derive the underlying from
   `marketPrice(market, position.underlyingCropId)` and the posted margin from state.
3. **Finance Night** (`finance-system.ts#createFinanceSystem`): `financialLifecyclesNight` →
   `advanceFinancialLifecycles`. For each open position: if `optionExpired(...)`, settle at the
   engine close (fallback to strike if the price is absent) and post the settlement leg + margin
   release, emit `OPTION_AUTO_SETTLED`, mark `status` exercised/expired. Then the margin-call loop
   re-checks short positions (`optionMarginCallCents` nets posted margin, so a call already posted by
   the market pass is not charged twice).
4. **Cash sync.** Both passes write `finance.cashCents = accountBalanceCents(ledger, 'cash')` when
   cash changes; `assertLedgerBalanced` runs on validation.
5. **Observation.** `observe-alerts.ts#namedDeadlines` pushes `option:expiry:<id>` with kind
   `option_expiry`, `enablingTool: 'settle_option'`, and severity from `daysUntil`; inside
   `NAMED_DEADLINE_HORIZON_DAYS = 60` it appears in `buildObservation.deadlines`. Notice codes map
   to `get_options` (`OPTION_MARGIN_CALL`, `OPTION_AUTO_SETTLED`).

## Findings relevant to this stage

- **F-01 (High)** — nightly mark persists the wrong value (same formula as stage 3).
- **F-02 (Low)** — the option maintenance floor ignores persisted standing.
- **F-08 (Low)** — persisted mark fields are not covered by `assertOptionsPosition`.

## Status

- Evidence class: `source-verified` only; runtime not re-probed.
- Outcome: **functionally present** — nightly mark, margin call, and once-only expiry settlement
  all wired; the marked value is wrong per F-01.
