# Findings and fixes — test weight and protein

Evidence tags: S = source-verified, R = runtime-probed, A = committed-artifact.

## Active findings

### F16-01 (High) — `harvestGrade` ignores protein [S]
`engine/harvest.ts:172-190` accepts only moisture and test weight. Protein affects grade solely through `maltingBarleyQuality` → `maltingGrade` at `crop-completion.ts:1816-1823,2233`. Fix: correct doc/prompt wording to name both paths; do not add protein to `harvestGrade` (would double-count the malting factor).

### F16-02 (Medium) — `yieldPotential` is yield-only [S]
`engine/yield.ts:17-25` has no quality fold; `yieldWithDailyQuality` (`:27-32`) is a separate multiplier. Fix: document the two-step chain in `lat.md/nutrient-herd-detail.md#Uptake shapes`.

### F16-04 (Low) — silent feed fallback [S]
Missing `field.proteinInputs` sets `maltingFactor = 0.7`, grade `feed` (`crop-completion.ts:1824-1827`) with no rejection notice. Fix: emit an enabling-tool notice before settlement.

### F16-05 (Low) — stale symbol location [S]
`barleyProteinPctFromNitrogen` is defined at `engine/crop-nutrients.ts:127`, not `crop-completion.ts` as the prompt cites; `crop-completion.ts:34` imports it. Fix: correct the citation.

## Resolved / now-fixed
- **F16-03 (was Medium, no schedule tool / raw offers): RESOLVED.** `get_quality_schedule` (`quotes.ts:354-381`) publishes `GRADE_DISCOUNTS`, test-weight bands and malting premium; `get_spot_quote` (`quotes.ts:109`) publishes the authoritative graded quote; observation exposes `proteinPct`/`testWeightLbPerBu`/`spotQuoteCentsPerUnit` (`observe-views.ts:661-673`). [S+A]
- **Nitrogen→protein→lot→grade→cash is live** — `crop-nutrients.ts:127` → `crop-quality.ts:1561` → `crop-completion.ts:1816-1823,2233,2245` → `market-sale-paths.ts:215`. Runtime probe: `US No. 1=0`, `light test weight=0.08`, `feed=0.12`, `malting=0` haircuts. [S+R]
- **Caller prices rejected / engine quote authoritative** — `markets-tool-sell-spot.ts:187-199`, `markets.ts:838`. [S]

## Evidence boundary
No fresh 365-day `--seed 1` probe; published reference lens uses seed 3 (`deltaCents: 24744, pass: true`). Helper numbers were executed via Node native TypeScript.
