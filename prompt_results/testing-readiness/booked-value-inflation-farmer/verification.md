# Verification

## Fixed evidence setup

- Seed: 42 (fixed); the prompt example `--seed 1` was not run.
- Ruleset: current. Opening scenario: "standard diversified farm". Horizon: 365 days.
- Runtime: **not re-probed** (no simulation, provider, `bun test`, check chain or lat CLI).

## What was verified

- `settledLotPriceCents` enforces `min(book value, graded quote)` and zero at a
  zero quote (source).
- Grade haircuts come from the single `GRADE_DISCOUNTS` table (source).
- Counterparty score/penalty are passed from state accessors, not caller args (source).
- Dispatcher echo guard covers `REJECTED_PRICE_ARG_KEYS` (source).
- No tool writes `lot.valueCents` from caller input (grep).

## What was not verified

- Runtime cash/NAV deltas across a 365-day run (no execution).
- Whether every permissive fallback schema actually accepts `valueCents`
  (schema-dependent; the finding is scoped to "where the schema accepts it").
- Direct-channel premium magnitudes against a live buyer (catalog/committed artifact only).

## Queries used

- `grep` over `src/farmbench` (include `*.ts`) for `REJECTED_PRICE_ARG_KEYS|PRICE_ARGS_USED_BY_TOOL`
- `grep` for `valueCents: (numberArg|input\[|args\[)` and `input\.valueCents|input\['valueCents'\]`
- `grep` for `settledValueFactor`, `counterpartyScore|deliveryMissPenaltyCents`
- `grep` for `IGNORED_SALE_PRICE_ARGS|FINISHED_GOOD_PRICE_ARGS|PRODUCT_PRICE_ARGS`
- Reads of `market-sale-paths.ts`, `grade-discounts.ts`, `state/nav.ts`, `dispatcher.ts`.

## Evidence summary

| Class | Count |
|---|---|
| source-verified | F18-1 |
| committed-artifact | channel premium table (no finding) |
| runtime-probed | 0 |
| historical | 0 |

## Enhancement pass

Re-verified against current source (no runtime; `lat` CLI not run):

- Confirmed: F18-1 - `valueCents` is still absent from `REJECTED_PRICE_ARG_KEYS`
  (`input-schema-fallbacks.ts:332-342`) while `assertSourceDerivedArgs` echoes only those keys
  (`dispatcher.ts:161-186`, called at `:975`); the fee is otherwise unchanged.
- Also re-confirmed: `settledLotPriceCents` ceiling (`market-sale-paths.ts:474`, `674-709`), zero-quote
  refusal (`:597-613`), state-derived grade table (`grade-discounts.ts` via `market-sale-paths.ts:380-406`)
  and engine-written `settledValueFactor` (`crop-completion-harvest.ts:1250-1264`).
- Corrected: none. Invalidated: none. New: none.
- Could not re-verify: which permissive fallback schemas actually accept `valueCents` (schema-dependent),
  and runtime cash/NAV deltas (runtime not re-probed).

Reads used: `tools/input-schema-fallbacks.ts`, `runner/dispatcher.ts`, `engine/markets.ts`,
`engine/market-sale-paths.ts`, `engine/crop-completion-harvest.ts`, `engine/grade-discounts.ts`.

Evidence classes: source-verified only. No committed-artifact, runtime-probed or historical claims were
added.
