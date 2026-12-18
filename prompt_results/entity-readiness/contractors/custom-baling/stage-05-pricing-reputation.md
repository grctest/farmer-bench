# Stage 5 - Pricing, rate curves and reputation

Fixed parameters: seed `farmbench-audit-baling-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour **not re-probed**.

## Verdict

**Partial.** `contractorRate` implements `base x (1 + 1.5 x bookedShare^2)` capped at 2.5x base, ceiled to whole dimes; baling's base is 1,400 and its ceiling is 3,500 c/acre. `contractorAllocationFactor` is exactly `0.8 + score/250` with 0/50/100 -> 0.8/1.0/1.2, read from persisted contractor reputation. A higher offer changes nothing. One defect: the reputation-adjusted capacity is used as the booked share for pricing, so standing is not "capacity only" - it also discounts the rate (BAL-10).

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_contractor_market`, `get_machinery_status`, `hire_contractor` | orders 71.9 / 43 / 72 | quote builders | none for quotes | - | - | `contractorScore`, `contractorBand`, `contractorAllocationFactor` | - | `src/farmbench/engine/contractor-capacity.ts#contractorWeekQuote` | source-verified |
| Reachable | - | - | - | - | - | reputation is always readable (neutral 50 when unseen) | - | - | `src/farmbench/engine/reputation.ts#getCounterpartyReputation` | source-verified |
| Executed | `hire_contractor` | `M/A/E` | rate locked from quote | booking stores `ratePerAcreCents` | settlement posts it | `contractor_booking` | - | `contractor_expense`/`cash` | `#bookContractor` | source-verified |
| Effective | - | - | rate rises with booked share to the cap | - | - | - | quote table | cost | `src/farmbench/engine/commercial-helpers.ts#contractorRate` | source-verified |
| Observable | - | - | - | - | - | - | per-week `quotedRateCents`, `index`, `remainingCapacityPct` | - | `#contractorWeekQuote` | source-verified |
| Repeatable | - | - | pure function of (seed, year, service, week, context) | - | - | - | same inputs, same quote | - | `#contractorRate` | source-verified |

## Trace

### 1. The curve

`contractorRate(baseCents, remainingCapacityPct)` (`commercial-helpers.ts` lines 16-29):

- throws `RangeError('CONTRACTOR_UNAVAILABLE')` when `remaining <= 0` (pure, no mutation);
- `booked = 1 - remaining/100`;
- `rate = base * (1 + 1.5 * booked^2)`;
- returns `min(base * CONTRACTOR_RATE_CEILING_MULTIPLE, ceil(rate/10) * 10)`.

`CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5` (line 13). For baling: base 1,400, ceiling 3,500 c/acre. At 100% remaining the rate is 1,400; at 50% it is 1,925 -> 1,930; at 21.21% (peak week of the fixed seed) 2,710; at near-zero remaining it approaches 3,500. At exactly 0% remaining the published quote is 0 (not 3,500), because `contractorWeekQuote` guards with `remaining > 0` (`contractor-capacity.ts` lines 350-353) - the ceiling is asymptotic in the observable quote.

`contractorQuotedRateCents(base, remaining)` is a direct delegation (`contractor-capacity.ts` lines 212-218), and `contractorWeekQuote` publishes `baseRateCents` and `quotedRateCents` from the same inputs (`323-356`).

### 2. The offer floor

The hire handler requires a whole-cent offer at or above `quotedRatePerAcre` (`hire-contractor.ts` lines 584-601 and 752-771). Above-quote offers are ignored for pricing and echoed in `ignoredArgs` (`602-613`, `772-776`). `bookContractor` accepts `offeredRateCents` only as a type field it never reads (`contractor-capacity.ts` lines 363-374), so an offer cannot buy capacity or crew-days.

### 3. Reputation factor

`contractorAllocationFactor(score)` clamps to 0..100 (NaN -> 50) and returns `0.8 + score/250` (`contractor-capacity.ts` lines 517-527): 0 -> 0.8, 50 -> 1.0, 100 -> 1.2. `reputationAdjustedContractorCapacityPct` multiplies remaining capacity by it and rounds to two decimals (`529-547`). The score is read from persisted state by `contractorContext` (`hire-contractor.ts` lines 142-153) via `getCounterpartyReputation`, whose neutral default is 50 (`reputation.ts` lines 64-65 and 135-147).

### 4. The leak: standing changes the price

`bookContractor` computes `remainingCapacityPct = contractorAdjustedRemainingPct(quote, context)` and then prices `contractorQuotedRateCents(base, remainingCapacityPct)` from that **reputation-adjusted** value (`contractor-capacity.ts` lines 389-405). The same adjusted value feeds the quote table and the observation. Therefore for identical physical scarcity a trusted farm (score 100) pays less than a neutral one: with physical remaining 50%, adjusted is 60% at score 100, so booked share is 40% instead of 50% and the baling rate is 1,740 vs 1,930 c/acre (1,400 x 1.24 = 1,736, ceiled to a dime). The design text says standing is a "priority/allocation signal" and the prompt requires it "to capacity only"; price is not capacity. Recorded as BAL-10. The capacity cap itself is correct: `contractorAvailableCrewDays` still bounds the bookable days by the physical free days (`460-477`).

### 5. What reputation does not do

- It does not create crew-days: `availableCrewDays` is capped by physical free days (`contractor-capacity.ts` lines 464-477).
- It does not mint cash: the only cash legs are the locked cost at hire/settlement and the 25% penalty.
- It is not caller-supplied: the handler reads it from state; no tool argument names it.

### 6. Fixed-seed quote points

From Stage 3's source-derived table: week 0 = 1,400 c/acre (40 acres = 56,000 cents), week 24 = 2,710 c/acre (108,400 cents), tightest week 25 = 2,880 c/acre (115,200 cents). Bounds for any seed on a bookable week: 1,400..3,500 c/acre (56,000..140,000 cents for 40 acres).

## Findings

- BAL-10 (Medium) - reputation-adjusted capacity is used as the priced booked share.

## Not re-probed

The arithmetic is evaluated directly from the published formula. The fixed-seed quote values are source-derived (RNG port cross-checked against a historical probed value), not runtime-probed.
