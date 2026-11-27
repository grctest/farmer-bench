# Stage 6 — Payroll analogue: equity, patronage and settlement

**Verdict: Partially functional.** Equity and both patronage postings are real and reach NAV, but the same delivered bushels are patronized twice and the two patronage rates disagree.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Gate / result |
|---|---|---|---|
| `coopEquityValueCents` is computed from persisted equity and enters NAV | source-verified | `engine/coop.ts:101-112`, `:115-131` `coopEquityFromState`; `engine/scoring.ts:150-151` `defaultPricers.coopEquity`, `:559` `assembleNav` | Settled / pass |
| Patronage distributed at `PATRONAGE_CASH_PCT` through `postLedgerEntry` | source-verified | `engine/coop.ts:14` `PATRONAGE_CASH_PCT = 0.5`, `:40-56` `patronageSplitCents`; `tools/registry/community.ts:230-268` posts both legs; `engine/finance/transfers-night.ts:61-103` posts via `applyEffects` | Settled / pass |
| Equity cannot be minted twice | source-verified (false) | `deliver_to_coop` credits equity per delivered bu (`community.ts:227-268`) and `patronageNight` re-credits 0.5% of `crop_sales + livestock_sales` on day 365 (`transfers-night.ts:51-127`) — which includes the delivered bushels | Settled / fail (OB-CR-01, Critical) |
| Patronage matches delivered volume | source-verified (partial) | Delivery path uses `patronageCents(bushels, 5c/bu)` (`community.ts:227-229`); Night path uses `coopPatronageCents(eligibleCents, 0.005)` (`coop-system.ts:19-24`, `transfers-night.ts:59`) | Effective / fail (OB-CR-12) |
| Cash and receivables settle once | source-verified | Both paths post balanced entries through `postLedgerEntry`/`applyEffects`; cash recomputed from `accountBalanceCents` (`community.ts:283-286`, `transfers-night.ts:62-103`) | Settled / pass (per posting), fail (double posting) |
| `assertStateInvariants` guards co-op equity parity | source-verified (false) | `engine/state/invariants.ts:89-...` has no coop assertion; `assertLedgerBalanced` only checks entry balance, not `coop.equityCents` vs `coop_equity` balance | Settled / fail |

## Full end-to-end trace

1. **Public tool/action + exact schema.** `join_coop` (`finance.ts:1201-1267`, `shares` safe integer > 0), `get_coop_equity` (ignores caller `equityCents`/`haircutPct`, reports `ignoredArgs`), `deliver_to_coop` (`lotId`, `bushels`), `leave_coop` (`finance.ts:1501-1559`). Patronage has no direct tool; it is a side effect of delivery and Night.
2. **Registration/availability predicate.** `financeToolEntries` and `communityToolEntries`; `TOOL_REGISTRY` (`registry.ts:380`), duplicate check `:434`, provider-visible `:520`, phase `M/A/E` for mutations.
3. **Handler.** `join_coop` posts `coop_equity` debit / `cash` credit of `membershipShareCents(shares)` = shares × 100,000c (`finance.ts:1217-1237`). `deliver_to_coop` posts sale, then cash patronage (`cash` debit / `coop_patronage` credit) and equity patronage (`coop_equity` debit / `coop_patronage` credit) (`community.ts:230-268`).
4. **Engine mutation.** `coop.equityCents` grows on join, capital calls, delivery patronage and Night patronage; `cashPatronageCents` grows on delivery and Night; `lastPatronageYearIndex` written only by Night (`transfers-night.ts:113`). `leave_coop` writes equity 0 and shares 0 via `coopDeparture`.
5. **Scheduler/Night caller.** `patronageNight` fires only at `clock.day === 365` and only when `coop.lastPatronageYearIndex !== clock.yearIndex` (`transfers-night.ts:51-53`); wired into `finance-system.ts` Night composition (patronage tenth). `settleDueCoopCapitalCalls`/`writeDownCoopFailure` in `lending-night.ts:103-104`.
6. **Persisted state + invariants.** `coop` seam `state/types.ts:238-244`; ledger `coop_equity`, `coop_patronage`, `cash`, `owner_equity`, `losses`. No co-op invariant; `assertStateInvariants` checks ledger balance and non-negativity only.
7. **Observation/alert.** `COOP_PATRONAGE` notice (`transfers-night.ts:116-126`); delivery result returns `patronageCents` and `coopEquity` (`community.ts:308-318`); `get_coop_equity` returns haircut value; `buildObservation` co-op block (`observe.ts:1789-1800`).
8. **Ledger/NAV settlement.** NAV `coopEquity` pricer uses `coopEquityValueCents(coop.equityCents)` at 15% haircut (`coop.ts:17,101-112`; `scoring.ts:150-151`). Patronage cash is income (`coop_patronage` in `taxableIncomeIncludingPatronageCents`, `transfers-night.ts:23-39`).
9. **Exact source symbols.** `engine/coop.ts#PATRONAGE_CASH_PCT`, `#patronageSplitCents`, `#patronageCents`, `#coopEquityValueCents`, `#coopEquityFromState`, `#membershipShareCents`, `engine/coop-system.ts#coopPatronageCents`, `engine/finance/transfers-night.ts#patronageNight`, `#taxableIncomeIncludingPatronageCents`, `engine/scoring.ts#defaultPricers`, `#assembleNav`, `engine/state/invariants.ts#assertStateInvariants`.
10. **Evidence class.** Source-verified; runtime not re-probed. The double credit is an impossibility proof from source arithmetic, not a runtime observation.

## Stage conclusion

Both legs reach the ledger and NAV, but equity and cash are credited twice for the same bushels: once at delivery and again at the day-365 Night sweep. The two patronage bases (5c/bu vs 0.5% of sales) also disagree, so the published rate is not a single authority.
