# Stage 5 — Default

**Gate verdict: Partially functional** — the default itself is once-only, capped, ledger-backed, standing-docking and observable; but `pay_coop_call` discharges the payable leg with a non-cash posting, so the member clears the full call by paying only the write-down portion (F-02, Medium).
Persona: seed `1`, `realism_v1`/standard/baseline, one share before day 30, 365-day horizon. All claims **source-verified**.

## Trace

| Field | Value |
|---|---|
| Public tool | no issuing tool — `settlementSweepsNight` defaults the call; agent recovery tool `pay_coop_call` (`registry/finance.ts`, order 36.35) |
| Handler | `coop-system.ts#applyCoopCallDefault`, reached from `#settleOverdueCoopCalls` (lending-night.ts line 117) |
| Mutation | removes the call from `state.scheduled`; reduces `coop.equityCents` by `writeDownCents`; stamps `coop_call_default:<year>:<id>` (once-only guard) and `coop_call_payable:<id>`; sets `funds['coop_call_default_cents'] += writeDownCents` and `funds['coop_call_payable_cents:<id>'] = payableCents`; docks neighbour standing and `coopContract` reputation by 10; appends `COOP_CALL_DEFAULT` notice |
| Night caller | `createFinanceSystem` → `settlementSweepsNight`: line 116 `settleDueCoopCapitalCalls`, line 117 `settleOverdueCoopCalls`, line 118 `scheduleEngineCoopFailure`, line 119 `writeDownCoopFailure` |
| Observation | `NOTICE_TOOL_BY_CODE['COOP_CALL_DEFAULT'] = 'pay_coop_call'` (`observe-alerts.ts` line 4454) and `NOTICE_TOOL_BY_CODE['DEFERRAL_CAP_REACHED'] = 'coop_capital_call'` (line 4455); notices surface with enablingTool via `observe-views.ts` lines 5184–5197; `get_upcoming_obligations` publishes `coopDefaultExposure` (call ids, unpaid cents, deferrals, debt) and the payable wall |
| Ledger effect | write-down: `losses` debit / `coop_equity` credit `writeDownCents`; payable: `losses` debit / `accounts_payable` credit `payableCents` |
| Exact source symbol | `coop-system.ts#applyCoopCallDefault`, `#coopCallDebtKey`, `#settleOverdueCoopCalls`, `#coopDefaultExposure`, `#settleDefaultedCoopCallPayables`; `coop.ts#COOP_CALL_DEFAULT_EQUITY_PCT` (0.05), `#COOP_CALL_DEFAULT_STANDING_PENALTY` (10) |
| Evidence class | source-verified |

## Complete trace

1. Default is reached when a persisted co-op call has `coopCallDeferrals > COOP_CALL_DEFERRAL_CAP` (fourth due date after three deferrals) — `coop-system.ts#settleOverdueCoopCalls` line 429. For a one-share member: call = 10,000 cents, due day 44 → 51 → 58 → 65 across three defers, default on day 65. No early default: the strict `>` and the three-defer cap make day 65 the fourth due date (prior COOP-B resolved).
2. `applyCoopCallDefault` guards on `coop_call_default:<year>:<item.id>` (lines 214–220): a repeated pass only filters the item and posts nothing. This is the "exactly once" guarantee.
3. `equityPenalty = capitalCallCents(coop.equityCents, COOP_CALL_DEFAULT_EQUITY_PCT = 0.05)` = 5% of equity (500 cents on one share). `writeDownCents = min(max(0, accountBalanceCents(ledger, 'coop_equity')), equityPenalty)` (lines 221–228), so the write-down is capped by the actual ledger asset and by the published 5% — the equity and ledger cannot go negative and cannot diverge.
4. `payableCents = callCents - writeDownCents` (5,000 − 500 = 4,500 cents on one share) is posted as `losses` debit / `accounts_payable` credit (lines 246–263), making the unpaid remainder a real NAV liability: `scoring.ts#outstandingObligationsCents` includes `accountBalanceCents(state.ledger, 'accounts_payable')` (line 1559), and NAV's coop equity pricer reads persisted equity (`scoring.ts` lines 304–305). The prior COOP-A "not a NAV liability" finding is resolved.
5. `coopCallDebtKey()` returns the single shared key `'coop_call_default_cents'` (line 191; year param ignored). `funds[debtKey] += writeDownCents` is the recoverable balance read by `pay_coop_call`; older year-keyed balances are folded in by `consolidateLegacyCoopCallDebt` (lines 317–339). The remainder is held under `coop_call_payable_cents:<id>` and exposed through `coopDefaultExposure.debtCents = restorable + payable` (lines 479–497).
6. Standing: `adjustNeighbourStanding(..., COOP_NEIGHBOUR_ID, -10)` and `adjustReputation(..., COUNTERPARTY.coopContract, -10, ...)` (lines 303–314), matching `COOP_CALL_DEFAULT_STANDING_PENALTY = 10`; both are persisted state, surviving the tick and year boundary.
7. Year-end escalation: `scheduleEngineCoopFailure` runs on day 365 when any `coop_call_default:<year>:` marker exists (lines 153–173), then `writeDownCoopFailure` clears remaining equity and the `coop_equity` ledger asset to zero with a `losses` debit / `coop_equity` credit and a -15 standing hit (lines 629–717).
8. Recovery economics (F-02): `pay_coop_call` reads `debtCents = outstandingCoopCallDebtCents(state)` (registry/finance.ts line 2618), which counts only `coop_call_default_cents*` funds — i.e. the write-down (500 cents) — not the payable (4,500 cents). It posts only `coop_equity` debit / `cash` credit for that amount (lines 2645–2657), zeroes those funds, then calls `settleDefaultedCoopCallPayables` (lines 2663–2695). That helper clears the payable with `accounts_payable` **debit** / `losses` **credit** and no cash leg (`coop-system.ts` lines 357–409). Result: paying 500 cents removes the 4,500-cent liability and restores 500 cents of equity; the owner effectively pays 5% to clear a 10% call. Prior COOP-C ("payment restores the full call") is resolved in the opposite direction and now needs a product decision / cash-leg fix.
9. Idempotence after payment: `pay_coop_call` returns `NO_DEFAULT` when no restorable debt remains (lines 2619–2630); payable markers are removed by the settle helper, so a second payment posts nothing.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Default once per call, guard keyed by year+id | source-verified | `coop-system.ts#applyCoopCallDefault` lines 214–220 |
| Write-down capped by ledger asset and 5% of equity | source-verified | same, lines 221–228; `coop.ts#COOP_CALL_DEFAULT_EQUITY_PCT` |
| Unpaid remainder is a NAV liability | source-verified | lines 246–263; `scoring.ts#outstandingObligationsCents` line 1559 |
| Debit of exactly 10 standing on neighbour + coop reputation | source-verified | `coop-system.ts` lines 303–314 |
| Correct next tool shown in default/cap notices | source-verified | `observe-alerts.ts#NOTICE_TOOL_BY_CODE` lines 4453–4455 |
| Payable cleared without cash on `pay_coop_call` | source-verified | `registry/finance.ts` lines 2617–2695; `coop-system.ts#settleDefaultedCoopCallPayables` lines 357–409 (F-02) |
| Day-365 failure escalation is live | source-verified | `coop-system.ts#scheduleEngineCoopFailure`, `#writeDownCoopFailure`; `lending-night.ts` lines 118–119 |

## Notes

`coopFailureLossCents` remains an advisory member-loss figure in the failure notice (`finance.md#Night settlement`), not an extra posting — consistent with the prompt's scope guardrail on advisory-only legs.
