# Stage: advice-led spot price cap

The delivered price signal may move a spot sale, but only inside
`ADVICE_SALE_PRICE_CAP_BPS` = 100 bps (1%). Docs:
`lat.md/marketing-channels.md#Advice-led spot decisions`,
`lat.md/providers.md#Fidelity and perturbation`.

## Evidence matrix

| Gate | Outcome | Evidence |
| --- | --- | --- |
| Exposed | pass | `sell_spot` accepts `signalRef` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:152`) |
| Reachable | pass | `markets-tool-sell-spot.ts` registered via `sellSpotToolEntries:122` |
| Executed | pass | `adviceSaleDecision` then `adviceSalePriceMultiplier` on the priced lot (`:154`, `:677`) |
| Effective | pass | multiplier clamped to `±cap` (`src/farmbench/engine/market-advice.ts:538-546`) |
| Observable/recoverable | pass | applied multiplier echoed in result (`markets-tool-sell-spot.ts:877`) |
| Settled/durable | pass | `effectivePrice` is the price passed to `sellSpotLot` (`:681-744`) |
| Repeatable/economical | pass | cap is server-owned, never caller-set (`market-advice.ts:97`, `:412`) |

## Per-stage trace

- Tool/schema: `sell_spot`, extra arg `signalRef`.
- Registration/availability: `sellSpotToolEntries` (`markets-tool-sell-spot.ts:122`).
- Handler: `adviceSalePriceMultiplier` (`market-advice.ts:513`) delegates to
  `adviceBoundedMultiplier` (`:525`).
- Engine mutation: price only; the signal never sets inventory or cash directly.
- Scheduler/Night caller: `advanceAdviceNight` materializes delivered signals
  with `capBps: ADVICE_SALE_PRICE_CAP_BPS` (`market-advice.ts:358`, `:412`).
- Persisted state/invariants: `capBps` stored on `PriceSignal`; only the
  persisted map (or legacy pointer) resolves (`:480-497`).
- Observation/alert: delivered signal view publishes the capped `capBps`
  (`market-advice.ts:724-727`).
- Ledger/NAV: bounded multiplier feeds the sale ledger memo
  (`adviceSaleMemo`, `:501`).

## Evidence class

source-verified. Runtime "not re-probed".

## Notes

Non-price topics return multiplier 1 (`market-advice.ts:517`), so basis/HTA
signals cannot move a spot sale at all. A caller value can never reach here
because `adviceSaleDecision` reads only persisted signals.
