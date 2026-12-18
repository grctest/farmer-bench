# Stage 6 — Cost settlement

**Question:** is the visit cost a real cash debit and not merely displayed? Is the subscription fee settled?

## Documented contract

`lat.md/information-programs.md#Sensors and subscriptions`: subscriptions are "prepaid for 365 days"; `advisedVisitCostCents` "waives a covered source's fee". `lat.md/finance.md` / `lat.md/finance-night.md`: ledger postings debit an expense and credit cash; cash is recomputed from the ledger.

## Traced live chain

- **Visit cost (real debit):** `src/farmbench/tools/registry/info-advice.ts#get_advice` computes `visitCostCents = advisedVisitCostCents(source.id, source.costCents, records, current)` (446–451) and, when >0, posts `postLedgerEntry` with `professional_fees` debit / `cash` credit (628–647). It then recomputes `finance.cashCents = accountBalanceCents(ledger, 'cash')` (683–693). The result also reports `costCents`, `publishedCostCents`, `subscriptionWaiver` (736–738). So the fee is a real cash debit; a covered source posts nothing (waiver is genuinely free, not just relabelled). The `sources` list also computes `coveredBySubscription` from the same helper (372–377).
- **Scouting visit cost:** `info-economy.ts#scout_field_visit` charges `payCash(state, costCents, 'Scouting visit: ...')` (line 759) — real cash debit; subscription reduces noise, not this fee.
- **Subscription purchase:** `src/farmbench/tools/registry/info-economy.ts#subscribe` calls `payCash(state, offer.costCents, 'Information subscription: ...')` (lines 554–558). `src/farmbench/tools/registry/info-common.ts#payCash` (lines 55–82) posts a `professional_fees` debit / `cash` credit and recomputes `finance.cashCents`. The handler then persists `subscriptionRecords` and the `subscriptions` id list (561–567). Guards: insufficient cash → `INSUFFICIENT_FUNDS` (535–545); duplicate → `ALREADY_ACTIVE` (515–527).

## What works

Both the per-visit fee and the subscription fee are genuine cash debits through the double-entry ledger; cash is recomputed from `accountBalanceCents`, not trusted from a displayed number. The waiver produces a real zero-cost call. `src/farmbench/engine/state/invariants-community.ts#assertSubscriptions` (lines 300–341) re-checks cost/multiplier/lag/coverage against the catalog at validation time, so a caller cannot forge a cheaper subscription.

## What is broken / missing

- **F3 (LOW): prepaid treatment.** `payCash`'s default account is `professional_fees` (an expense, `src/farmbench/engine/ledger.ts` line 117), so a 365-day prepaid subscription is expensed in full on day 1. `prepaid_expenses` exists as an asset account (`ledger.ts` line 69) and is included in NAV (`src/farmbench/engine/scoring.ts` line 813) and used for other prepaids (`input-market.ts`, `machinery-system.ts`, `supply-shocks.ts`), but subscriptions skip it. A mid-year snapshot therefore understates NAV by the unexpired term's value and front-loads the profit hit, contradicting the "prepaid for 365 days" documentation. This is an accounting-fidelity defect, not a broken cash debit.
- **F5 (INFO): vacuous waiver** for `advisory_desk` — its covered sources `farm_lender` and `equipment_dealer` already cost 0 (`info-network.ts` lines 93–111), so its advertised "waives visit fees" benefit is 0.

## How to fix

In `info-economy.ts#subscribe`, post the debit to `prepaid_expenses` and add a nightly amortization step in `src/farmbench/engine/finance-system.ts` keyed by `subscriptionRecords` (inclusive `expiresYearIndex`/`expiresDay`, prorated over `durationDays`) crediting `prepaid_expenses` and debiting `professional_fees`; keep a once-only marker per subscription id. Alternatively, document the immediate-expense treatment explicitly in `information-programs.md#Sensors and subscriptions`. For F5, reword the `advisory_desk` description or change its covered set.
