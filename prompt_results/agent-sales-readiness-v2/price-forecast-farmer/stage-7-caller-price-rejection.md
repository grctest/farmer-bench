# Stage 7 - Caller-price rejection

Is a caller-supplied forecast price rejected in favour of the engine-derived
close?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Forecast value | caller-supplied by design: it is the prediction being scored | `src/farmbench/engine/marketing-plan.ts:331-421` |
| Realized value | engine-derived from the close; never a caller field | `src/farmbench/engine/marketing-plan.ts:480-488` |
| Sale price args | `FINISHED_GOOD_PRICE_ARGS` rejected/echoed | `src/farmbench/tools/registry/markets.ts:141-149` |
| Rejected price keys | shared set echoed by the dispatcher | `src/farmbench/tools/input-schema-fallbacks.ts:770-780`, `src/farmbench/runner/dispatcher.ts:162-188` |
| Allowed price args | only audited tools (`place_limit_order`, `make_negotiation_offer`, ...) | `src/farmbench/tools/input-schema-fallbacks.ts:802-813` |

## Trace

A forecast's `value` is meant to be the agent's own estimate; the *actual*
against which it is scored is always the engine close, never a caller number.
On the sale side, caller price arguments are rejected or echoed: the agent
cannot set the sale price by claiming one. The `priceIsStateDerived` flag
documents that a caller-supplied sale price never settles.

## What works

- Scored actuals are engine-derived.
- Sale price marks cannot be injected by the caller.

## What is missing

- Nothing for this stage.

## Fix

None.

## Evidence class

source-verified.
