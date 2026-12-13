# Stage 4 — Decision reach

A terminal-derived signal changes a real marketing decision: the delivered price signal adjusts a
`sell_spot` quote inside the published 1% cap, and the agent can observe the feed is active. There
is no direct link to market-report days; the terminal sharpens the read, the agent chooses timing.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Sale consumes a delivered signal | `sell_spot` resolves `signalRef` via `adviceSaleDecision` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:154-170`) | source-verified |
| Bounded price effect | `adviceSalePriceMultiplier` applied to the engine quote (`markets-tool-sell-spot.ts:697`); cap `ADVICE_SALE_PRICE_CAP_BPS = 100` (`src/farmbench/engine/market-advice.ts:68`, `526-536`) | source-verified |
| Only persisted signals resolve | `adviceSaleDecision` looks up `deliveredSignals`/legacy last signal, rejects unknown/stale (`market-advice.ts:488-511`) | source-verified |
| Caller cannot supply the price | `REJECTED_PRICE_ARG_KEYS` in `assertSourceDerivedArgs` (`runner/dispatcher.ts:162-188`) | source-verified |
| Signal precision comes from the read | pending request stores `noise` and `fidelity` (`info-advice.ts:629-650`) | source-verified |
| Work-order rail | work orders also resolve an advice signal (`src/farmbench/tools/registry-work-orders.ts:589`) | source-verified |
| Observability | `get_advice` returns `observationFidelity`, `marketSensorMultiplier`, before/after error bands (`info-advice.ts:768-790`); `get_sensors`/`list_sensors` list the terminal | source-verified |
| Report rhythm independent | `MARKET_REPORTS`/`advanceMarketRhythmNight` (`src/farmbench/engine/market-rhythm.ts`) never read sensors | source-verified |

## Trace

- Public action: `get_advice` → later `sell_spot {signalRef}`.
- Handler: `info-advice.ts:270-800`; `markets-tool-sell-spot.ts:154-200`, `690-700`.
- Engine mutation: delivered signal persisted; sale quote adjusted by the bounded multiplier.
- Scheduler/Night: signal delivery at `dueAt`; market reports are a separate Night step.
- Persisted state/invariants: `deliveredSignals`, sale ledger.
- Observation: fidelity and band fields, `get_sensors`.
- Ledger/NAV: sale proceeds (bounded adjustment).
- Evidence: source-verified structural reach; the realized price improvement is not re-probed.

## Findings

- **MT-01 (Medium, shared with stage 2):** a field-bound terminal produces no market multiplier, so
  the decision reach silently disappears for that purchase.

## Verdict

**Fully functional for decision reach** on the normal (field-less) install path: the feed is
observable and the signal is a bounded, engine-owned input to a real sale.
