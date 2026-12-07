# Stage: quote authority on the final sale

Whether the final sale uses the engine quote rather than a caller price.

## Evidence matrix

| Concern | Tool/schema | Registration/availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol (file:line) | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Settled lot price | settlement input | n/a | `settledLotPriceCents` | none (pure price) | n/a | none | payable price/refusal | cash basis | `src/farmbench/engine/market-sale-paths.ts:474-529` | source-verified |
| Caller-price aliases | sale args | filtered from schemas | `IGNORED_SALE_PRICE_ARGS` / `REJECTED_PRICE_ARG_KEYS` | none | n/a | none | `ignoredArgs` echo | none | `src/farmbench/tools/input-schema-fallbacks.ts`; `lat.md/tools.md:37` | source-verified |
| Prompt contract | n/a | n/a | protocol line | none | n/a | none | "any caller priceCents is ignored" | none | `src/farmbench/providers/prompt.ts:148` | source-verified |

## Trace

- `settledLotPriceCents` documents and implements that the engine's graded
  market quote is the authoritative payable price; a lot's own settled value is
  an accounting cost basis and "can only reduce payable cash, never exceed the
  quote. Neither input can be set by a sale caller" (`market-sale-paths.ts:467-473`).
- Caller price aliases are filtered out of provider schemas
  (`REJECTED_PRICE_ARG_KEYS`), and the prompt states the caller price is
  ignored (`prompt.ts:148`).
- `lat.md/enterprise-economics.md:41` records the payable price as the lower of
  booked value and quote, with a zero quote staying zero.

## Conclusion

Fully functional. No caller mark can mint money through the sale path.
