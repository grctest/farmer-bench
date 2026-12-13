# Stage 6 - Caller-price rejection

Does a forged caller-supplied price or unit get rejected in favour of the engine-derived
c/lb quote?

- Probe command (intended): `bun run farmbench smoke --seed 1`, `sell_direct` with
  `priceCents`, `priceCentsPerUnit`, `premiumCents` and `unit: "bu"` on a sunflower lb lot;
  inspect `ignoredArgs` and the settled price.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` :221-236.
- `src/farmbench/tools/registry/market-channels.ts:919-928` (echo list),
  :1140-1235 (engine price).
- `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` :1216-1290
  (`unit` at :1290).
- `src/farmbench/runner/tool-validation.ts:157-183, :286-351`.

## Verdict: works with a low alias gap

Works:

- Every price alias is caller attestation: accepted only to be echoed in `ignoredArgs`,
  never read into the quote. The quote is the engine market price scaled by channel
  premium and standing, then graded.
- `qualityAdjustedPriceCents` and `settledLotPriceCents` read only state-derived inputs.

Gap (F65-02):

- `unit` is a declared common argument, and the default argument policy treats the shared
  migration vocabulary as provisionally honoured, so passing `unit: "bu"` is neither
  rejected as unsupported nor echoed in `ignoredArgs` - it is silently dropped. The
  engine still uses the catalog unit, so there is no mispricing, but the caller gets no
  feedback that the unit was ignored.

Fix: add `unit` (and any other read-but-unused common key) to the sale handlers' echo
list, or remove it from the migration vocabulary.

Findings: F65-02.
