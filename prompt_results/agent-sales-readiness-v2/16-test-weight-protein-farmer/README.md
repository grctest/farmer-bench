# 16 - Test-weight-protein farmer

Audit of the quality-band lens: do test weight and protein move grade and price,
and does nitrogen-derived protein reach settlement?

## Verdict

**Partially functional -> Partially functional (unchanged).**

> **Enhancement pass:** re-verified against current source. Counts:
> confirmed 4, corrected 0, invalidated 0, new 1 (NEW-01 Low: quality schedule
> reports the US No. 1 rate as the default discount). F16-2's fix was flagged
> as needing improvement: adding the malting premium inside the shared
> settlement reader would double-pay on the logistics path. Runtime
> magnitudes remain not re-probed.

- **Technical result:** test weight is consumed by `harvestGrade`
  (`src/farmbench/engine/harvest.ts:275-297`) and is observable
  (`observe-views.ts:845`). Nitrogen-derived protein is computed by
  `barleyProteinPctFromNitrogen` (`src/farmbench/engine/crop-nutrients.ts:132`)
  and stored on `harvestReport.proteinPct`
  (`crop-completion-harvest.ts:1383-1385`), read back by
  `lotQualityPricingInputs` (`market-sale-paths.ts:200`). Protein reaches grade
  only through the barley malting branch (`crop-completion-harvest.ts:759-788`;
  `crop-quality.ts:1888`), **not** through `harvestGrade`. The malting premium
  constant is paid only on specialty/contract channels
  (`markets-specialty.ts:1524`, `logistics.ts:1796`), not at `sell_spot`, where
  `malting` and `US No. 1` share a 0% haircut (`grade-discounts.ts:29,33`).
- **Economic result:** a malting-vs-feed grade difference is worth 12% of the
  quote at spot and a 150c/bu premium on contract; within-band protein changes
  lot value only through the harvest value factor. Not re-probed at runtime.

## Files

- [stage-01-orientation.md](stage-01-orientation.md)
- [stage-02-yield-protein-setup.md](stage-02-yield-protein-setup.md)
- [stage-03-nitrogen-to-protein.md](stage-03-nitrogen-to-protein.md)
- [stage-04-grade-formation.md](stage-04-grade-formation.md)
- [stage-05-malting-band.md](stage-05-malting-band.md)
- [stage-06-public-sale.md](stage-06-public-sale.md)
- [stage-07-band-discrimination.md](stage-07-band-discrimination.md)
- [stage-08-settlement-evidence.md](stage-08-settlement-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed evidence setup

seed 42, current ruleset, "standard diversified farm", 365 days, runtime
**not re-probed**.
