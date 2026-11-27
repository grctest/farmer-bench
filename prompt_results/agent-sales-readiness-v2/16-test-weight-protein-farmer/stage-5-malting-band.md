# Stage 5 — Malting band

This is the stage v1 flagged most heavily. Current source shows the suspected "self-certify the premium" seam is closed: `maltingBarleyQuality` has one live production caller, a lot without a persisted protein spec is forced to feed, and caller-supplied protein/moisture/germination/price arguments at specialty settlement are ignored.

## What works

- `maltingBarleyQuality` (`crop-quality.ts:665-703`) is live: `crop-completion.ts:945` calls it with state-derived protein, moisture and seed-lot germination; its `valueFactor` multiplies `settledValueFactor` (`crop-completion.ts:1091`) and its `grade` becomes `malting` or `feed` (`:951-952`, `:1118`). [[lat.md/crops#Crop quality and rotation memory]]
- `crop-completion.ts:953-957` explicitly refuses the malting claim when `field.proteinInputs` is absent (`maltingFactor = 0.7`, `grade='feed'`).
- `settle_specialty_contract` (`markets-specialty.ts:1108-1190`) requires `lot.harvestReport.proteinPct` or returns `MALTING_SPEC_REQUIRED`; caller `proteinPct`/`moisturePct`/`germinationPct` are appended to `ignoredArgs` (`:1119-1122`), and caller `maltingPriceCentsPerBu`/`feedPriceCentsPerBu` are ignored (`:1191-1204`). The engine pays `price + MALTING_PREMIUM_CENTS_PER_BU` (150¢) for in-spec and `price - 40¢` for feed (`:1205-1227`).
- `settledLotPriceCents` (`market-sale-paths.ts:109-177`) is the single price authority at that call site (`:1021`).

## What is broken or missing for an AI agent

- The accepted malting `valueFactor` saturates: `clamp(1 + (11 - |pct-11|)*0.01, 0.95, 1.08)` (`crop-quality.ts:699`) gives 1.08 to any protein within ±3 points of 11%, so band discrimination inside 9–12.5% is flat (F-04).
- The malting contract's `passedSpec` input still gates identity/compliance (`markets-specialty.ts:1155`); a caller can only make the claim *worse*, which is safe but undocumented at the tool surface.
- `GRADE_DISCOUNTS.malting = 0` and `feed = 0.12` (`market-sale-paths.ts:22-37`) mean the lot-grade discount and the contract premium are separate levers; an agent reading only the spot quote will not see the +150¢ until it opens the specialty path.

## How to fix

Replace the flat accepted factor with a calibrated within-band curve and expose the premium in the pre-sale quality schedule (stage 1 fix).

## Evidence

- `src/farmbench/engine/crop-quality.ts:665-703`, `crop-completion.ts:931-957,1091,1118`, `tools/registry/markets-specialty.ts:1108-1227`, `market-sale-paths.ts:22-37,195-196`.
- Live caller chain: `maltingBarleyQuality ← crop-completion.ts:945 ← harvest work order ← settledLotPriceCents ← markets-specialty.ts:1021`.
- No runtime probe (F-09). [[lat.md/marketing-channels#Specialty contracts]]
