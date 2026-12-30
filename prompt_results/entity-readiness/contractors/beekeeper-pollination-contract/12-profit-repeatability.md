# 12 — Profit and repeatability

## Scope

Reconcile the pollination fee against the yield gain on the pollinated crop in a fixed-seed season; a second year must produce fresh offers with a new `yearIndex` and the one-contract-per-year rule holding. Technical support and economic viability must be reported separately; no scripted reference or single seed establishes profitability.

## Evidence matrix

| Element | Source symbol | Evidence class |
|---|---|---|
| Fee level | `pollinationOfferFeeCentsPerHive`: midpoint 7750 × bid factor 0.9–1.1 → 6975–8525¢/hive | source-verified |
| Yield boost band | `bees.ts#pollinationFactor`: pumpkin sensitivity 1 → return factor 0.85–1.15; canola/sunflower 0.5 → 0.925–1.075; soybean 0.25 → 0.9625–1.0375 | source-verified |
| Required hives | pumpkin 1/acre (`CROP_POLLINATION`) | source-verified |
| Yield price basis | crop valuation `referencePriceCentsPerUnit` (e.g. pumpkin 500¢/bu, yieldPotential 200 bu/acre in tests) | source-verified |
| Next-year offers | `pollinationOffers`: `yearIndex = projectedThisYear ? currentYear : currentYear + 1`; bumps by 1 when any contract already exists for that year; caps at `currentYear + 1` | source-verified |
| One contract per year | accept handler `DUPLICATE_YEAR`; offer generation year bump | source-verified |
| Fresh offer harvest season | new offer IDs carry the new `yearIndex`; `pollinationOfferKey` includes year and field | source-verified |
| Fee reality | every accepted contract is internal; no fee flows (stage 06) | source-verified |
| Fees vs yield gain (arithmetic) | on a 100-acre pumpkin field at 200 bu/acre × 500¢ = 100,000¢/acre; 15% gain = 15,000¢/acre vs 7,750¢/hive × 100 hives = 775,000¢ — fee exceeds a single-season 15% gain unless the grower already owns the hives | source-derived arithmetic |

## Trace

A fixed-seed 365-day run would produce an offer for the crop bloom window, accept it before bloom, place the farm's own colonies, get up to +15% yield on a pumpkin stand at full coverage, then settle the contract at Night. Because the fee is never charged, the "profit" cannot be stated as a paid-service P&L through the public tool; the agent's actual economics are the pollination yield gain from its own colonies. A second year (or a year after settlement) re-derives fresh offers with `yearIndex + 1`, and the one-contract-per-year rule holds because any persisted contract for the target year advances the offer year.

## Verdict

**Partially functional / economically unverifiable.** Technical support for repeat cycles is present. Economic viability of a paid neighbour-apiary contract cannot be established because the fee leg is unreachable; the source arithmetic above is a sanity bound, not a seed result. No runtime probe was performed.

## Findings

- **F-01 (High)** — the fee leg is the missing economic half of this stage.
