# Stage 2 — Finishing lines

`PROCESSING_LINES` must be the real published yields, costs, prices and shelf-life bands in use, with a bouquet/wreath line. Today it is authoritative for five non-flower lines.

## What works

- `PROCESSING_LINES` (`value-added-processing.ts:38-135`) is a single `as const` table with `cheese` (yield 0.11, 60-day shelf life, 8,500¢/kg), `butter` (0.045, 45 days, 9,500¢/kg), `canning` (0.9, 365, 1,200), `freezing` (0.97, 180, 1,500) and `curing` (0.72, 90, 3,000).
- The table is the authority for daily capacity (`:569`, `profile.capacityKgPerDay`), labour (`:585-590` with `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` at `:217`), energy (`:591`), yield (`:603`), shelf life (`:637`) and register price (`:150-152`). No parallel price table exists.
- `isProcessingLineId` (`:286-288`) is the single validity check, used by the tool registry (`tools/registry/value-added-processing.ts:30`) and the state invariant (`engine/state/invariants-extra.ts:877`).
- Capital cost is a real `equipment`/`cash` posting (`value-added-processing.ts:447-463`) with `ALREADY_INSTALLED` and six-line caps (`:435-441`).

## What is broken or missing for an AI agent

- **No bouquet or wreath line.** The table keys at `:39,52,65,88,111` are dairy, produce-preserve, freezer and meat-curing. A `buildProcessingLine` call with `kind:'bouquet'` returns `UNKNOWN_PRODUCT` (`:433`).
- No flower input aliases: `PRODUCE_INPUT_IDS` (`:155-165`) lists potato/tomato/carrot/onion/cabbage/lettuce/pumpkin/sugar_beet; `MEAT_INPUT_IDS` (`:167-178`) lists meat products; no cut stems.
- The table is code-level, not catalog-driven; the price comment at `:31-36` admits "the product catalog has no `processed_*` rows yet", so register prices have no catalog provenance row either (F-05).
- `MAX_PROCESSING_LINES = 6` (`:202`) leaves room for only one more line; two new flower lines (bouquet + wreath) would exceed the cap unless it is raised.

## How to fix

1. Add `bouquet` and `wreath` rows to `PROCESSING_LINES` (`value-added-processing.ts:38-135`) with provisional, sourced yield/cost/price/shelf-life values registered in `catalog/provisional.ts#PROVISIONAL_REGISTER`.
2. Add a `cut_stem`/`flower` input group to `rawInputProductId` (`:180-188`) and accept it in `processValueAddedBatch` (`:530-539`).
3. Raise `MAX_PROCESSING_LINES` (`:202`) to at least 7 and add a catalog `processed_*` product domain for the register prices.

## Evidence

- `src/farmbench/engine/value-added-processing.ts:31-135,150-152,202,217,286-288,427-463,530-539,569,585-603,637`; `tools/registry/value-added-processing.ts:30`; `engine/state/invariants-extra.ts:877`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('build_processing_line', { kind: 'wreath' })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: `UNKNOWN_PRODUCT`, cash unchanged. [[lat.md/catalog-domains#Products, markets, and finance]]
