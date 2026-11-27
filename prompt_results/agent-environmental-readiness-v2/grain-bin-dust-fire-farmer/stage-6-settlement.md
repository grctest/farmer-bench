# Stage 6 — Settlement

**Verdict: Works.** Dust loss, smoke-damaged grade, sample grade and nightly spoilage all reach bushels, ledger and revenue.

**Design intent.** `lat.md/compliance-trade.md` expects smoke damage and mycotoxin limits to change delivered value, not just warn.

**Source-verified trace (S).**
- `recordBinEntry` (`bin-entry.ts:314-341`) posts `losses`/`inventory` and mutates lot `quantity`, `valueCents`, `grade`. Since sale paths price from lot grade and quantity, the haircut reaches cash.
- `grade-discounts.ts#GRADE_DISCOUNTS` is the single discount table with `smoke_damaged: 0.35` and `sample: 0.15` (`:21-49`); `elevator.ts#gradePriceMultiplier` (`:302`) and `market-sale-paths.ts#GRADE_DISCOUNTS` (`:128-129`) alias it, so no outlet disagrees.
- `effectiveGradeForLot` is applied at every outlet (`markets.ts:742`, `markets-tool-sell-spot.ts:518`, `logistics.ts:1611`, `market-channels.ts:129`); nightly shrink is consumed in `market-system.ts:419` via `grainNightShrinkLoss`.

**Runtime probe (R).** Not run for full sale state; `GRADE_DISCOUNTS` values and the `smoke_damaged`/`sample` keys were read from source.

**What works / gaps.** Settlement is end-to-end and uses one price authority. Gap: `recordBinEntry` writes `grade:'smoke_damaged'` but does not stamp a "dust event" provenance marker on the lot other than the notice; a later re-grade (e.g., drying) can overwrite the damaged grade without clearing the ledger loss, which is conservative rather than exploitable.

**Fix.** Optional: carry `smokeDamaged: true` on `storageQuality` so downstream grade recomputation cannot silently erase the damage (Low: `bin-entry.ts#recordBinEntry`, `engine/state/types.ts`).
