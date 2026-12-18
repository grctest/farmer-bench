# Stage 2 - Projection

Trace horizon-sorted known payables, cash on hand, shortfall and historical ledger cash flow. This stage
explicitly records what `project_cash_flow` does **not** model.

## Metadata

| Item | Value |
| --- | --- |
| `rulesetId` | `realism_v1` |
| Opening scenario | `standard` |
| Horizon | 365 days / 1,460 ticks |
| Seed | None - source-only audit |

## Tools in this stage

| Item | Detail |
| --- | --- |
| Tool / action | `project_cash_flow` (`project_cash_flow`), `get_financial_report` (`get_financial_report`) |
| Exported schema | `project_cash_flow`: `horizon_days` (1-365), `dry_run`; `get_financial_report`: `from_day`, `to_day`, `cursor`, `limit`, plus unrelated common keys |
| Registration | `finance.ts` order 26.6 (phase `*`, `readOnly: true`); `observe.ts` order 6.5 (phase `*`) |
| Availability predicate | None; both available every phase |
| Handler | `finance.ts` 1197-1257; `observe.ts` 194-306 |
| Engine mutation | None (read-only) |
| Night caller | None (the same `upcomingObligationItems` is called from `upcomingObligations` reads and from `observe-views.ts` 5285 for `Observation.cashFlow`) |
| Persisted state and invariants | None written |
| Observation / alert | `cashFlow` block every round plus the high-severity `cash_flow:payable_wall` alert |
| Ledger / NAV settlement | Reads `finance.cashCents` and the ledger journal only |
| Source symbols | `src/farmbench/tools/registry/finance.ts#project_cash_flow`, `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`, `src/farmbench/engine/financial-report.ts#buildCashFlowReport` |
| Evidence class | source-verified |

## What `project_cash_flow` actually computes

```
obligations = upcomingObligationItems(state, requestedHorizon)   // obligations-night.ts 66-315
projectedBalanceCents = state.finance.cashCents - obligations.totalCents
shortfallCents = max(0, -projectedBalanceCents)
critical = projectedBalanceCents < 0
historicalLedgerCashFlow = buildCashFlowReport(state.ledger)      // whole journal, no window
```

**`project_cash_flow` is payables-only.** It does not model receivables, scheduled income, incoming
credit-disbursements, crop sales, or government payments. Its `basis` field is the literal `payables_only` and
`receivablesModeled` is `false`. The `historicalLedgerCashFlow` leg is a historical journal total (it includes
the opening capital posting), not a forecast. It must never be presented as a full cash forecast, and an agent
should treat `critical: false` as "no known payable exceeds cash", not as "the farm will stay solvent".

## What the payable wall contains

`upcomingObligationItems` collects, for the horizon:

- wages payable (payroll deadline or now);
- scheduled `contractor_booking`, `lease_payment`, `coop_capital_call` and crop-share items;
- defaulted co-op call payables recorded on the applications seam;
- recorded `state.obligations` rows;
- every term loan's **full balance** at its due date (overdue flagged);
- crop-insurance premiums (farmer-paid share) until `premiumDueDay`, and non-crop renewal premiums until their renewal day;
- fixed/crop-share lease rent installments for the current and next year, with paid installments removed via ledger once keys;
- property-tax installments;
- a recorded `mandatoryPaymentFailure`.

Items are sorted by absolute due day, then kind, then id, and summed. Past-due scheduled items stay on the wall
with `overdue: true`.

## Findings

**LM-06 (Medium) - the wall and projection omit recurring Night cash charges and accounts payable.**
`upcomingObligationItems` has no row for the nightly upkeep reserve
(`upkeepReserveNight` -> `upkeepReserve(machinery+structures resale, 0.05/365)` in `finance-system.ts` 180 and
`obligations-night.ts` 644-694), no row for inventory carry under supply shocks
(`inventoryCarryChargeNight`, `finance-system.ts` 62-108), and no row for `accounts_payable` or `taxes_payable`
ledger balances. On the canonical opening fleet (machinery resale 18,800,000c + structures 6,500,000c =
25,300,000c) the nightly upkeep reserve alone is `round(25,300,000 * 0.05/365) = 3,466c`, i.e. about 104,000c
per 30-day projection and 1,265,090c per year - a certain cash debit the projection never shows. Worse,
`postUncoveredObligation` (`obligations-night.ts` 342-389) books an unpaid lease-rent shortfall to
`accounts_payable`, and the wall then *drops* that installment because `pastUnpaid` is false once the
uncovered-obligation once key exists (`obligations-night.ts` 229-241). The unpaid debt is real but leaves the
wall. Fix: add wall rows for the prorated upkeep reserve and carry (derived from the same helpers), add
`accounts_payable` + `taxes_payable` rows, and keep an uncovered installment on the wall while its payable
remains. Regression: (positive) open a standard run, project 30 days, and assert `payableCents` includes
`3,466 * 30` of upkeep reserve; (negative) a lot with no payables must still project zero shortfall, and a paid
lease installment must not reappear.

**LM-07 (Medium) - `get_financial_report`'s exported schema omits implemented modes.** The handler accepts
`days` (default 30), `category` (`income`/`expense`/account id) and `monthly` (`observe.ts` 194-306), and the tool
description advertises them. They are absent from `fallbackArgKeysFor('get_financial_report')` (the generated
table has no such keys and `COMMON_TOOL_ARG_KEYS` does not add them), so `readToolArgKeys` cannot keep them and
the closed exported schema rejects them with `VALIDATION_ERROR`. The only expressible window is
`from_day`/`to_day` inside the current crop year. Fix: add `days`, `category` and `monthly` to
`TOOL_ARG_KEYS_BY_NAME['get_financial_report']` (or to a per-tool allowlist) and pin the schema in
`tests/unit/tool-schema-parity.test.ts`. Regression: (positive) a dispatcher call
`get_financial_report {monthly: true}` returns monthly rows; (negative) an unknown `category` is still a
structured `VALIDATION_ERROR`.

**LM-06b (Low) - premium deadlines disappear after the due day.** In `upcomingObligationItems` a crop premium is
skipped once `state.clock.day > policy.premiumDueDay` (183-194), and a non-crop premium once past its renewal
day (195-218), even when the premium was never paid. If the insurance billing night drove cash negative instead
of collecting, the unpaid premium is no longer visible on the wall. Fix: keep the row while
`premiumBilledYearIndex !== yearIndex` (unbilled/unpaid) and mark it overdue.

**V34-03 (historical lead, still open).** The prompt's implementation notes record payables-only projection as
disclosed but incomplete. Current source agrees: the disclosure is explicit (`basis`, `receivablesModeled`), and
the omissions above are the current, source-verified shape of the incompleteness. This report re-derived it;
no prior report was used to establish it.
