# Stage 7 — Caller-price rejection

## Operational question

Is a caller-supplied macro-adjusted price rejected in favour of the engine
quote?

## Answer

**Yes — caller pricing is rejected on every tested boundary.** There are two
enforcement layers:

1. **Closed schemas.** `order_input` (via `inputActionSchema` /
   `schemaWithExtraArgs`) and the auto-generated `get_input_market` schema
   reject unknown macro keys (`commodityMovePct`, `unitPriceCents`,
   `macroAdjustedUnitPriceCents`, `betaCommodity`) with `VALIDATION_ERROR`
   before any handler runs.
2. **Echo / explicit refusal.** Declared read-only price keys
   (`priceCents`, `price_cents`, `pricePerLb`, `salePriceCents`,
   `marketValueCents`, `costCents`, `grossCents`) are accepted only to be
   echoed; `assertSourceDerivedArgs` in the dispatcher adds any missing
   discarded price key to `ignoredArgs`, and `sell_spot` goes further and
   refuses the sale with `INVALID_SALE` / `CALLER_PRICING_IGNORED`.
   `READ_ONLY_IGNORED_ARG_KEYS` and `REJECTED_PRICE_ARG_KEYS` live in
   `src/farmbench/tools/input-schema-fallbacks.ts`.

Relevant code:
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`
- `src/farmbench/runner/dispatcher.ts#assertSourceDerivedArgs`
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
- `lat.md/tools.md` — boundary policy ("acceptance is only honest when the
  discarded value is returned to the caller")

## Runtime-probed evidence (seed 1, day-5 close, corn 475)

`probes/probe-macro-caller-price.seed1.ts` / `.out`:

| Call | Caller input | Response |
|---|---|---|
| `get_input_market` | `commodityMovePct: -95`, `corn: 1` | `VALIDATION_ERROR` |
| `get_input_market` | `priceCents: 1`, `unitPriceCents: 1` | `VALIDATION_ERROR` (additional properties) |
| `order_input` | `priceCents: 1` | `PARTIAL_FILL`, engine `unitPriceCents: 56`, cash delta −4,536, `ignoredArgs: ["priceCents"]` |
| `order_input` | `commodityMovePct: -95` | `VALIDATION_ERROR` (additional property) |
| `order_input` | `unitPriceCents: 1`, `macroAdjustedUnitPriceCents: 1` | `VALIDATION_ERROR` (additional properties) |
| `sell_spot` | `priceCents: 999999` | `INVALID_SALE` / `CALLER_PRICING_IGNORED`, cash delta 0, `ignoredArgs: ["priceCents"]` |
| `sell_spot` (honest) | — | `OK`, engine quote `475`/bu, cash delta +45,885 |

The quote the order settled (56) is exactly the same as the engine quote
returned by the read tool with no args, and the honest spot sale settled at
the engine corn close (475), not a caller number.

## What works

- Unknown or tampered macro keys cannot reach the handler.
- Declared price-like keys are never used to price; they are echoed.
- `sell_spot` refuses a forged price outright rather than silently ignoring
  it, which is the strongest form of the policy.
- `get_input_market` rejects a caller-supplied move instead of computing with
  it.

## What is broken or missing

No defect found on this stage. One minor ergonomics note: `get_input_market`
with a caller `priceCents` returns the generic Ajv message
`"must NOT have additional properties"` without naming the offending key,
which makes self-correction slower for an LLM. Consider a structured
`unsupportedArgs` list (the dispatcher already has that mechanism).

## Evidence

- `src/farmbench/tools/input-schema-fallbacks.ts#READ_ONLY_IGNORED_ARG_KEYS`
- `src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`
- `src/farmbench/runner/dispatcher.ts#assertSourceDerivedArgs`
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
- `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (`order_input` does not read any price key)
- `probes/probe-macro-caller-price.seed1.ts` / `.out`
- `lat.md/tools.md` — Agent tools and boundary policy
- `lat.md/error-model.md` — Validation boundaries

