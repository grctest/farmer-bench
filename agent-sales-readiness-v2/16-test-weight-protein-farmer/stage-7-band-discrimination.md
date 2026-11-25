# Stage 7 — Band discrimination

The persona's proof obligation is that a low-protein and a high-protein lot settle at different cash. The code path supports a real gap: in-band malting pays a +150¢/bu contract premium and a zero grade discount, while an out-of-band lot becomes feed with a 12% haircut and a −40¢/bu contract adjustment. A fixed-seed A/B probe could not be executed here.

## What works

- `maltingBarleyQuality` returns `grade: 'malting'` + `valueFactor ≤ 1.08` for 9–12.5% protein, moisture ≤13.5%, germination ≥95% and quality ≥0.75; otherwise `grade: 'feed'` + factor 0.65–0.8 (`crop-quality.ts:688-701`).
- `GRADE_DISCOUNTS` gives malting 0 and feed 0.12 (`market-sale-paths.ts:22-37`); `MALTING_PREMIUM_CENTS_PER_BU = 150` and `MALTING_FEED_DISCOUNT_CENTS_PER_BU = 40` (`:195-196`) are applied by `maltingBarleySettlementCents` (`markets-specialty.ts:1210-1226`).
- Both grades reach the same settlement authority, so the gap is monetary, not merely a label (`settledLotPriceCents` at `markets-specialty.ts:1021`; lot value from `crop-completion.ts:1091`). [[lat.md/enterprise-economics#Chains and sale paths]]

## What is broken or missing for an AI agent

- **No A/B probe was possible**: `bun` is not installed (`command -v bun` empty; `bun run farmbench run --driver scripted_farm_year --seed 1` → exit 127), and source reads intermittently failed with `Input/output error`. The claimed price gap is code-verified only (F-09).
- Within the accepted band the factor is flat (F-04), so the agent cannot optimise *toward* 11% once it clears 9%; only the malting/feed boundary pays differently.
- The committed reference artifact's `mechanicScenarios` include `pulse_grain_sale` (seed 1, +7,739¢, `sell_spot` OK) but no malting-vs-feed counterfactual, so no committed artifact proves the band gap.

## How to fix

Add a seed-1 mechanic scenario that harvests two barley lots with in-band/out-of-band protein, settles both via `settle_specialty_contract`, and asserts a positive cash delta; commit its hash and revenue to the reference artifact.

## Evidence

- `src/farmbench/engine/crop-quality.ts:688-701`, `market-sale-paths.ts:22-37,195-196`, `tools/registry/markets-specialty.ts:1210-1226`.
- `docs/reference/scripted-year-baseline.json` — `mechanicScenarios` has `pulse_grain_sale` but no protein-band counterfactual.
- Probe unavailable (F-09). [[lat.md/validity-evidence#Baselines]]
