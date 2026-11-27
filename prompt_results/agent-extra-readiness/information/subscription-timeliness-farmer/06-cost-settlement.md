# Stage 6 — Cost settlement

**Question:** is the visit cost a real cash debit and not merely displayed?

**Source-verified — yes.** `src/farmbench/tools/registry/info-advice.ts:361-387` resolves `visitCostCents` from `advisedVisitCostCents` (0 when covered), rejects `INSUFFICIENT_FUNDS` when a positive cost exceeds cash, then posts a ledger entry at lines 512-531 (`professional_fees` debit, `cash` credit) and resets `state.finance.cashCents` from `accountBalanceCents(ledger, 'cash')` at line 551. `chargeAdviceHours` also books owner hours. The response echoes `costCents`, `publishedCostCents` and `subscriptionWaiver`.

The subscription purchase itself is a real debit: `registry/info-economy.ts#subscribe` calls `payCash(state, offer.costCents, …)` at line 474. So an agent pays once for the subscription and then pays zero per covered visit — the waiver is a genuine cash saving.

`advisedVisitCostCents` is coverage-scoped (`coveredSourceIds.includes(sourceId)`), so e.g. `weather_premium` waives only `paid_weather_service`, and `market_news` only `market_analyst`. A `get_advice` call on an uncovered source still charges its published cost.

**Verdict:** functional. No finding.
