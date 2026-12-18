# Stage 4 - Worst time to engage and lag consequences

**Result: Partially functional.** A request cannot be backdated and a stale or
low-accuracy report cannot mint a guaranteed profit, but the price signal is
anchored to the request-day snapshot: if the market rallies between request and
sale the "decision-usable" advice can settle the sale up to 1% *below* the
no-advice quote. Requesting just before a spike, or after a supply shock has
cleared, buys little or nothing for 50,000c.

## Evidence matrix

| # | Claim | Evidence class | Anchor | Verdict |
|---|---|---|---|---|
| 4.1 | A request cannot be backdated: the schema has no `claimDay`/`observedAt`, and the handler takes the request date from the clock. Committed test MA-02 feeds those keys directly and still gets `dueAt.day = 2` for a day-1 request. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 247-271, 609-614; `tests/unit/entity-readiness/contractors-market-analyst.test.ts` lines 205-225 | Pass |
| 4.2 | The immediate observation is provisional (`decisionUsable: false`) and never a sale input; only the delivered signal resolves at a sale. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 740-745; `src/farmbench/engine/market-advice.ts#adviceSaleDecision` lines 484-508 | Pass |
| 4.3 | Price truth is the request-day market price; a later spike is absent from the signal value but present in the current engine price the multiplier divides by. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 524-538, 659-664; `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier` lines 521-555 | Fail (MA-105, Medium) |
| 4.4 | Source-derived worst case: at a +10% move the median drift is about 0 and the lower tail reaches -1%; at +20% about 70% of draws clamp to -1%. The agent pays 50,000c for advice that can reduce the sale. | source-verified (source-derived arithmetic) | drift = `value/current - 1`, value ~ `1.1 x requestPrice + 0.4 x noise x requestPrice`; clamp lines 552-554 | Material (MA-105) |
| 4.5 | A supply-shock read bought after the shock cleared still delivers, but no settlement path reads it. | source-verified | `src/farmbench/engine/market-advice.ts` lines 283-292; no consumer | Fail (MA-104, High) |
| 4.6 | Acting on a low-accuracy report does not mint a guaranteed profit: the multiplier is bounded to +/-1% and can be negative; the bias gives positive expectation at an unchanged price, not a guarantee. | source-verified | `src/farmbench/engine/market-advice.ts` lines 533-555; `src/farmbench/tools/registry/markets-tool-sell-spot.ts` lines 701-719 | Pass (no mint) |
| 4.7 | A report that expires before use is refused, not silently applied. | source-verified | `src/farmbench/engine/market-advice.ts` lines 484-508; `src/farmbench/tools/registry/markets-tool-sell-spot.ts` lines 162-172 | Pass |
| 4.8 | The fee is sunk if the sale never happens or the report expires; there is no refund path. | source-verified | fee posts in `src/farmbench/tools/registry/info-advice.ts` lines 628-647; no refund symbol under `src/farmbench` | Pass (documented cost) |
| 4.9 | Reading advice does not itself mutate inventory or market prices. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 694-728 (only ledger, finance, hours, infoNetwork change) | Pass |
| 4.10 | The 1-day lag plus Night delivery means a request bought the day before a sale is not available at that sale's evening window (see MA-112). | source-verified | `sell_spot` phase `E`; Night pass `finance-system.ts:185` | Partial (MA-112, Low) |

## Full trace

1. **Public surface.** `get_advice {source:'market_analyst', topic:'price', crop_id}`
   then `sell_spot {crop, quantity, signalRef}` on a later day.
2. **Registration/availability.** `sell_spot` evening-only; `get_advice` any
   phase.
3. **Handler.** The request stores `groundedValue = marketPrice(requestDay)`;
   delivery builds `adviceObservation(source, groundedValue, noise, fidelity)`.
4. **Engine mutation.** Pending request and retained read persist; the fee posts.
5. **Scheduler/Night caller.** Delivery on `dueAt`; the signal keeps
   `truthObservedAt = requestDay`.
6. **Persisted state and invariants.** Decision expiry is `dueAt + 3`; expired
   signals stay in the bounded map and raise alerts.
7. **Observation/alert.** `truthObservedAt` is published separately from
   `observedAt`, so a careful agent can see the value is old.
8. **Ledger/NAV settlement.** Fee is sunk; the sale settles at
   `baseEffectivePrice x multiplier`.
9. **Repeat.** A second read on a later day gets a new snapshot; there is no
   carry-over.

## Worst-case scenarios (source-derived arithmetic, not probed)

- **Before a spike.** Request at price P; the market rises to 1.2P. The signal
  value is about 1.1P, so `value/current` is about 0.917: the multiplier clamps at
  -1% in roughly 70% of noise draws. The agent paid to receive a *lower* price
  than the no-advice quote.
- **After a shock cleared.** The `supply_shock` truth returns to the normal
  price and the delivered signal has no consumer anyway.
- **Expired.** No effect; the fee is lost.
- **Low roll.** Accuracy 0.60 means a wide noise spread (0.40); the +/-1% clamp
  hides most of it, but the bias term still pushes the common case to +1%.

## Findings in this stage

- **MA-105 (Medium)** - snapshot anchor and sign consequence after a favorable
  move.
- **MA-104 (High)** - supply-shock advice is record-only.
- **MA-112 (Low)** - effective two-day lag for an evening sale.

## Gate summary

| Gate | Verdict |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass |
| Effective | Partial (bounded but can be adverse; supply shock none) |
| Observable and recoverable | Pass (snapshot date and expiry published) |
| Settled and durable | Pass |
| Repeatable and economical | Partial, see stage 12 |

## Stage verdict

Partially functional. Backdating is impossible and stale references fail
safely, but the snapshot-anchor design makes the advice harmful in exactly the
"bought before a spike" case the prompt names, and the supply-shock topic never
reaches a decision.

Runtime status: **not re-probed** - no dispatcher probe, test run or live provider was authorized.
