# Stage 7 - Caller-price rejection

Is a caller-supplied entry or mark price rejected in favour of the engine
close?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Entry | engine term-structure quote only; no price argument in the handler | `src/farmbench/tools/registry/markets.ts:1129-1150` |
| Mark/close | engine futures mark | `src/farmbench/tools/registry/markets.ts:1280-1290`, `src/farmbench/engine/markets.ts:750-777` |
| Price args | rejected/echoed unless the tool is audited to read them | `src/farmbench/tools/input-schema-fallbacks.ts:770-813`, `src/farmbench/runner/dispatcher.ts:162-188` |
| buy_futures declared keys | no `priceCents` | `src/farmbench/tools/input-schema-fallbacks.json` (`buy_futures`) |
| Close declared keys | no price key | `src/farmbench/tools/input-schema-fallbacks.json` (`close_position`) |

## Trace

Neither `buy_futures`, `close_position` nor `deposit_futures_margin` declares a
price argument, and the handlers derive entry/exit from the market state. A
caller that passes a price key gets it echoed as ignored, never settled.

## What works

- No caller mark can set entry, exit or margin.

## What is missing

- Nothing for this stage.

## Fix

None.

## Evidence class

source-verified.
