# Stage 7 - Caller-price rejection

**Stage question:** is a caller-supplied curve price rejected in favour of the
engine quote?

## Design intent (docs)

- `lat.md/marketing-channels.md`: every path prices from engine state.
- `lat.md/tools.md#Tool contracts and perception` and
  `lat.md/tool-domains.md#Ignored argument policy`: a declared argument is
  honoured, echoed in `ignoredArgs`, or rejected; no argument is silently
  ignored.
- `lat.md/error-model.md#Tool result codes`: caller mistakes are
  `VALIDATION_ERROR`, never harness faults.

## Evidence (source-verified)

- `src/farmbench/tools/registry/markets.ts#buy_futures` reads only `crop`,
  `deliveryDay`, `qty`/`quantityBu` and `side`; it never reads a price,
  premium or mark argument, and it returns the engine `entryPriceCents`,
  `quoteSource: 'engine-term-structure'` and `spotPriceCents`.
- `src/farmbench/tools/registry/advanced-systems.ts#rollFuturesTool` derives
  both legs from engine quotes and states "Prices are never caller-supplied".
- `src/farmbench/tools/registry/markets.ts#close_position` derives the exit
  from `futuresMarkPriceCents`; no caller price is read.
- Schema side: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`
  filters `REJECTED_PRICE_ARG_KEYS` out of generated schemas unless a tool
  genuinely reads the key (`PRICE_ARGS_USED_BY_TOOL` has no futures entry), so
  `priceCents`, `markCents`, `premiumCents`, `underlyingPriceCents`, etc. are
  not advertised for the futures tools.
- Boundary side: `src/farmbench/runner/tool-validation.ts#validateToolArgs`
  runs the closed schema through Ajv (`additionalProperties: false`), and
  `#unsupportedToolArgs` rejects declared-but-unhonoured keys. On success,
  `src/farmbench/runner/dispatcher.ts#assertSourceDerivedArgs` appends any
  attempted rejected price key to `ignoredArgs`, so a discarded value is
  disclosed to the caller.

## What works

- No caller-supplied curve price can set the entry, mark or exit. Price-like
  keys are rejected by the schema or echoed in `ignoredArgs`; the engine quote
  always settles.
- Margin, fee and P&L are engine-derived from the quote.

## What is broken or missing

- **FC-08:** `crop_id`/`cropId` is advertised by the schema but not read by
  `buy_futures`, so a legitimate id alias is effectively ignored with no
  `ignoredArgs` disclosure - the same trust-surface class, though not a price.
- The handlers themselves do not echo ignored price keys; they rely on the
  dispatcher's generic echo. That is correct today but means a direct
  `invokeDirectTool` caller bypassing the dispatcher gets no echo.

## Fixes

1. Accept `cropId` as an alias (FC-08).
2. Keep relying on the dispatcher echo, or add explicit `ignoredArgs` to the
   futures handlers so direct callers see the same disclosure.
