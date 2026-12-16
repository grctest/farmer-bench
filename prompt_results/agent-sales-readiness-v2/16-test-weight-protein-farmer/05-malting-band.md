# Stage 5 — Malting band

**Question:** find live callers of `maltingBarleyQuality`; does a
malting-qualifying band pay more at settlement?

## What the source shows

- `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality` returns
  `accepted`, `grade` (`malting`/`feed`), `valueFactor` (accepted:
  `clamp(1 + (11 - |protein - 11|) * 0.01, 0.95, 1.08)`; rejected:
  `clamp(0.65 + quality*0.15, 0.65, 0.8)`) and a reason.
- Live callers:
  - `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`
    (folds `maltingFactor` into the harvested lot's value factor, stamps grade
    and protein);
  - `src/farmbench/engine/crop-quality.ts#cropQualityRefusal` (caps a malting
    lot to feed when out of spec);
  - `src/farmbench/engine/specialty-contracts.ts#maltingBarleySettlementCents`
    (contract settlement, called by `tools/registry/logistics.ts` around line
    1834 when a malting contract exists).
- At spot, `settledLotPriceCents` treats the lot value as a cost basis capped by
  the market quote (unless `stateDerivedValueFactor`), so an accepted malting
  `valueFactor` of 1.08 cannot lift a spot quote. `GRADE_DISCOUNTS.malting` is 0
  (same as `US No. 1`).
- The malting contract path pays `MALTING_PREMIUM_CENTS_PER_BU` (150) only on
  spec.

## Verdict

**Partly works (F1, Medium).** A rejected malting lot is discounted (feed
0.12 discount plus a lower value factor), but the malting *premium* pays only
through a malting contract at the elevator, not at spot. An agent hitting the
protein band with no contract sees no premium.

## Fix

Either expose the malting premium at spot as a state-derived value factor
(pass `stateDerivedValueFactor` where the lot's malting grade is persisted), or
make the contract requirement explicit in the malting band readout.

## Evidence

Source-verified: `engine/crop-quality.ts#maltingBarleyQuality`,
`engine/crop-completion-harvest.ts`, `engine/specialty-contracts.ts`,
`engine/market-sale-paths.ts#settledLotPriceCents`.
