# Stage 12 - Profit and repeatability

**Result: Partially functional technically; economically Not verifiable.**
A second read on a later day works with fresh advice and a new 1-day lag, and
guard paths fail safely. But no fixed-seed 365-day run was executed, and the
source-derived economics of a 50,000c read against a +/-1% sale cap are marginal
at best: one opening-farm corn crop cannot repay the fee even at the cap, and a
free source reaches the same cap.

## Evidence matrix

| # | Claim | Evidence class | Anchor | Verdict |
|---|---|---|---|---|
| 12.1 | A second read on a different day (or topic) legitimately charges again and gets a new lag window; there is no once-per-run lock. | source-verified + committed-artifact | `tests/unit/entity-readiness/contractors-market-analyst.test.ts` lines 238-250; `src/farmbench/engine/market-advice.ts` lines 153-162 | Pass |
| 12.2 | After 64 analyst reads the owner-hours ratchet returns `NO_OPERATOR` forever (MA-102), so the cycle is not repeatable across a full season. | source-verified (source-derived arithmetic) | `src/farmbench/tools/registry/info-advice.ts` lines 499-510; `src/farmbench/engine/market-advice.ts` lines 165-169 | Fail (MA-102) |
| 12.3 | At the +1% cap, one advised sale must be at least `50,000 / 0.01 = 5,000,000c` ($50,000) to repay the fee. | source-verified (source-derived arithmetic) | `src/farmbench/engine/market-advice.ts` line 65; `#adviceSalePriceMultiplier` lines 533-555 | Material |
| 12.4 | At the expected +0.435% (stage 2 row 2.11), break-even is `50,000 / 0.00435 ~ 11,500,000c` ($115,000) of advised sale. | source-verified (source-derived arithmetic) | same | Material |
| 12.5 | The opening farm is one 40-acre field. At the default-profile corn base price of 500c/bu (catalog may override) and an illustrative 200 bu/ac, the whole corn crop is 4,000,000c, whose 1% cap is 40,000c - below the fee. Even 250 bu/ac gives exactly 5,000,000c, i.e. only break-even at the cap. | source-verified (source-derived arithmetic) | `src/farmbench/engine/scenario.ts` lines 82-83, 708-710; `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` lines 339-346 | Material |
| 12.6 | The free `neighbour_coffee` source delivers the same +/-1% capped signal with expected +0.329%. The analyst's incremental expected edge is ~+0.106%, which needs ~47,200,000c ($472,000) of advised sale to repay 50,000c. | source-verified (source-derived arithmetic) | `src/farmbench/engine/info-network.ts` lines 51-61, 429-468; `src/farmbench/engine/market-advice.ts` lines 521-555 | Fail (MA-108) |
| 12.7 | A 25,000c vet read (0.90/0.04) earns ~+0.405% expected; the analyst's extra 25,000c buys ~+0.03%, needing ~83,000,000c of sale. | source-verified (source-derived arithmetic) | same; `src/farmbench/engine/info-network.ts` lines 83-91 | Fail (MA-108) |
| 12.8 | The 24,000c `market_news` subscription waives the fee for a year, removes the lag day and improves fidelity to 0.65, so any repeated use should buy it first; the per-read price is then dominated by its own subscription. | source-verified | `src/farmbench/engine/info-subscriptions.ts` lines 32-45, 176-208; `src/farmbench/engine/info-advice.ts` lines 364-378 | Fail (MA-107) |
| 12.9 | Reuse partly rescues the fee: one signal can price several sales of the same crop inside its 3-day decision window, so the 5,000,000c break-even is per signal, not per sale. | source-verified | `src/farmbench/engine/market-advice.ts` lines 484-508 (no once-key); `src/farmbench/tools/registry/markets-tool-sell-spot.ts` lines 154-193 | Pass (with caveat) |
| 12.10 | A fixed-seed 365-day run reaching terminal state without harness faults or money minting was **not** executed. | runtime-probed: none | operator constraint | Not re-probed |

## Full trace

1. **Public surface.** `get_advice` then `sell_spot`/`sign_marketing_contract`/`price_hta`.
2. **Registration/availability.** Reachable all season; opening cash 10,000,000c pays 200 reads before cash is the limit and 64 before hours is.
3. **Handler.** The fee is charged at request; the multiplier applies at sale.
4. **Engine mutation.** Cash and hours; delivered signals bounded at 24.
5. **Scheduler/Night caller.** Delivery on the due Night.
6. **Persisted state and invariants.** As stage 5/13.
7. **Observation/alert.** Signal value, band, cap, accuracy and expiry are visible.
8. **Ledger/NAV settlement.** Fee -50,000; sale benefit bounded at +1% (or -1%).
9. **Repeat.** Next day works; the season-long hours ratchet eventually stops it.

## Economic reconciliation (source-derived, seed not executed)

| Case | Expected multiplier | Break-even advised sale |
|---|---|---|
| Cap (+1%) | 0.01 | 5,000,000c |
| Analyst expected | 0.00435 | ~11,500,000c |
| Incremental over free neighbour | 0.00106 | ~47,200,000c |
| Incremental over 25,000c vet | 0.0003 | ~83,000,000c |

No generic reference profitability and no single seed establishes entity
profitability; the opening farm's whole corn crop sits at or below the cap
break-even.

## Findings in this stage

- **MA-102 (High)** - repeatability stops after 64 reads.
- **MA-107 (Medium)** - subscription dominance.
- **MA-108 (Medium)** - free/cheaper sources reach the same cap.
- **MA-105 (Medium)** - a favorable market move can turn the signal negative.

## Gate summary

| Gate | Verdict |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass (one cycle) |
| Effective | Partial |
| Observable and recoverable | Pass |
| Settled and durable | Pass |
| Repeatable and economical | Fail at scale (hours), economics not established |

## Stage verdict

Partially functional. The second cycle exists, but a full season is not repeatable because of the hours ratchet, and the fee is hard to justify against the bounded value it buys - especially when a free source reaches the same cap. The economic result is not established without a 365-day fixed-seed run.

Runtime status: **not re-probed** - no dispatcher probe, test run or live provider was authorized.
