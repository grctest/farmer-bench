# Settlement truth — bloom-spray pollination farmer

## Verdict

**Guarded.** The contract payable is recomputed from breach, delivery and grade state; caller grade/price keys are not authoritative.

## Design intent (lat.md)

`lat.md/marketing-channels.md#Specialty contracts` covers settlement and breach consequences; `lat.md/scoring.md#NAV and outcomes` requires state-derived value; prompt §3.5 requires the premium not to survive breach/downgrade.

## Current-source verification

- **source-verified** `bees.ts:1520-1565` — `beekeeperFallout`/`feeFactor` reduce the payable on a detected breach; the booking fallback caps undelivered settlements at 25%; `state/invariants-livestock.ts:575` re-derives the settled amount.
- **source-verified** `market-sale-paths.ts:205` `settledLotPriceCents` recomputes from lot/grade state; the honey grade comes from `apiary-quality.ts:299-350`.
- **source-verified** `apiary-gates.ts:127-158` supplies breach evidence; the settlement path (not the helper) posts cash.

## Observed state changes / rejection codes / score effects

- **source-verified:** a full premium cannot survive a detected breach (fee dock) or a humid-store downgrade (grade multiplier) or zero delivery (25% cap). The only imperfect case is the undelivered-spray breach record (`bloom-breach.md`), whose economics are still correct.
- **Rejection codes:** contract record errors and sale-boundary blocks; no caller price override.
- **Score effect:** payable and resulting cash/NAV follow state-derived factors only.

## Gap

No economic gap. The only caveat is documentation: `contractBloomSpray` returns evidence while `bees.ts` applies the fee change — a reader expecting the helper to post cash would misread the split implementation.

## Fix direction (prose only)

Cite the full settlement path (`apiary-gates.ts#contractBloomSpray` → `bees.ts#beekeeperFallout` → `invariants-livestock.ts`) in the prompt/lat cross-reference.

**Evidence: source-verified.**
