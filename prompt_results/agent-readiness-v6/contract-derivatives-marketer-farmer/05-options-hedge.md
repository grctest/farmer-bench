# Stage 5 - Options hedge

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `open_option`, `settle_option`, `get_options` registered |
| Reachable | Pass - catalog contract/side/quantity/strike |
| Executed | Pass (source) - engine-marked premium and margin |
| Effective | **Partial** - no physical-grain hedge constraint is enforced (`V35-02`) |
| Observable/recoverable | Pass - caller marks ignored, position cannot settle twice |
| Settled/durable | Pass (source) - once |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Premium splits intrinsic + sqrt-time, floored at catalog | `src/farmbench/engine/options.ts#quoteOptionPremiumCents`, `#optionIntrinsicValueCents`, `#optionTimeValueCents` | SV |
| Short margin is strike x qty x margin pct | `#optionMarginCents` | SV |
| Maintenance margin is 0.2 | `#OPTION_MAINTENANCE_MARGIN_RATE` | SV |
| Exercise is engine-decided | `#shouldExerciseOption`, `#optionExpired` | SV |
| Settlement pays no second premium | `#optionSettlementCashFlowCents` | SV |
| Night marks and margin calls | `src/farmbench/engine/market-system.ts#markOptionsToMarket`, `#postOptionMarginCalls` | SV |
| No hedge/physical constraint exists in the options module | grep: no `hedge`/`physical` in `src/farmbench/engine/options.ts` | SV |

## Trace

- Tools: open/settle/get (M/A/E or reads).
- Availability: catalog contract, cash for premium/margin.
- Handler mutation: position, cash, margin.
- Night: mark to market and margin calls.
- Persisted state: positions.
- Observation: margin state.
- Ledger/NAV: premium, margin, P&L.
- Rejection/recovery: invalid strike/quantity; early settle of open short refused.

## Notes

`V35-02`: the persona is a hedge marketer, but `open_option` admits a naked speculative position; the constraint is only in the persona description, not in code.
