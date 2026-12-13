# Stage 7 - Caller-price rejection

Does a forged caller-supplied close get rejected in favour of the engine quote, with the
attempted aliases reported as ignored?

- Probe command (intended): `bun run farmbench smoke --seed 1`, `sell_direct` on a
  `cut_flowers` lot with `priceCents`, `priceCentsPerUnit`, `premiumCents`, `valueCents`
  and `grade` set to extreme values; inspect `ignoredArgs` and the settled price.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` :221-236.
- `src/farmbench/tools/registry/market-channels.ts:919-928` (echo) and
  :1189-1229 (price).
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` :474-710.
- `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS` :77-105.

## Verdict: works

- Price aliases (`priceCents`, `price`, `priceCentsPerUnit`, `premiumCents`,
  `valueCents`, ...) are caller attestation marks: accepted only to be echoed in
  `ignoredArgs`, never read into the price.
- The direct-channel price is `directSalePriceCents(basePrice, premiumPct, standing)`
  handed to `settledLotPriceCents`, which reads the grade from lot state and caps any
  booked value at the graded quote. A caller number cannot enter.
- `grade` is likewise a declared attestation key echoed as ignored; the florist channel
  matches the persisted grade.

No defect found in this stage.

Findings: none.
