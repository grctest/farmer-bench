# Stage 3 — Gestation (conception to weaning, v4)

Gestation still advances deterministically with no loss risk.

**Works.** `advanceGestation` (`src/farmbench/engine/livestock-breeding.ts:57-75`) advances `daysBred` and flips `bred → lactating` at `BREEDING_WINDOWS[species].gestationDays`; `advanceHerdGestation` is wired into the Night tick, so in-year births happen (FX-01 FIXED).

**Still broken (CW-06).** There is no abortion/returns/embryonic-loss draw, and condition is not consulted by `advanceGestation`; a bred herd reaches calving with certainty. **Fix.** Add a seeded loss draw on a `breeding.loss` stream driven by condition/heat/disease, clear the scheduled `parturition` item on loss, and emit a `PREGNANCY_LOST` notice. Source-verified, runtime not re-probed.
