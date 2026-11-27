# Stage 6: Caller price

Is a caller-supplied price rejected in favour of the engine-published price?

## Design intent

lat.md/marketing-channels: caller price marks never move settlement.

## Source-verified evidence

- `sell_product` computes `finishedPrice = finishedGoodPriceCentsPerKg(product)` (`markets.ts:384`) and calls `sellFinishedGoodLot` without any caller price argument (`:675-679`).
- Caller price keys are collected into `ignoredArgs` via `FINISHED_GOOD_PRICE_ARGS` (`markets.ts:691-699`, returned at `:686-690`); `schemaWithExtraArgs` strips rejected price keys from provider schemas (`src/farmbench/tools/input-schema-fallbacks.ts:881-899`).

## Verdict

WORKS — caller prices cannot mint cash on the finished-good path.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
