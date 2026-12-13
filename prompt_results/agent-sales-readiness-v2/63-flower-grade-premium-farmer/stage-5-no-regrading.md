# Stage 5 - No regrading by caller

Does a forged `grade` or `premiumCents` on the sale tool get rejected, with the engine
deriving both from state?

- Probe command (intended): `bun run farmbench smoke --seed 1`, `sell_direct` and
  `settle_specialty_contract` with `grade: "florist_a"`, `premiumCents: 9999` and
  `priceCentsPerUnit: 9999` on a `florist_c` lot; inspect `ignoredArgs`.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` :221-236.
- `src/farmbench/tools/registry/market-channels.ts:919-928` (direct-sale ignored echo),
  :1200-1229 (settlement price).
- `src/farmbench/tools/registry/markets-specialty.ts:1261-1271` (grade from lot),
  :1328-1383 (ignored echo: price, malting, discount, grade, variety, passedSpec,
  cleanout, offType, isolation).
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts:96-105` (price marks) and
  :140-153 (ornamental rejected at spot).
- `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS` :77-105,
  `#validateToolArgs` :286-351.

## Verdict: works

- `grade`, `priceCents`, `priceCentsPerUnit`, `premiumCents` and the other aliases are
  caller-attestation/price marks: they are accepted only to be echoed in `ignoredArgs`,
  never used to price.
- The direct channel derives the grade from the lot (`directSaleEffectiveGrade`) and the
  price from the standing-scaled channel quote; the specialty tool derives the grade from
  `lot.grade` and the price from `settledLotPriceCents`.
- `sell_spot` rejects flower crops before any quote (`NON_BUSHEL_LOT`), so a bunch cannot
  be regraded through the grain path.
- Closed schemas reject undeclared keys, so `contaminated` (which would alter the grade
  label) cannot be passed through `settle_specialty_contract` today - see F63-01 for why
  that branch is still a latent defect.

Findings: none at this stage (F63-01 is latent, filed separately).
