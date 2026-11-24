# Stage 2 — Macro pricing (v4, seed 1)

**Works.** `src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents:84-102` applies `commodityMovePct` through `MACRO_COUPLING_BETAS` (`:41`) and `placeInputOrder` passes a real `commodityMove` derived from the corn market reference (`:625-633`). Indexed input quotes move with the commodity leg.

**Broken.** F-03 is unchanged: the call at `input-market.ts:629-633` passes only three arguments, so `energyMovePct` defaults to `0` (`:88`) and every `MACRO_COUPLING_BETAS.*.energy` weight — including diesel's 0.6 — is dead. There is no priced energy index.

**Agent impact.** The commodity leg works but the energy leg of the "macro signal" is fictitious. Source-verified, runtime not re-probed; no post-v3 fix landed.
