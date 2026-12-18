# Stage 4 - Penalty band

**Question:** does a score below 50 apply a real penalty at settlement, not just a label?

## What the docs promise

- `lat.md/livestock-systems.md#Welfare and husbandry`: `WELFARE_MINIMUM_STANDARD` is 50, "the no-discount floor"; bands step 85/65/50/30.
- `lat.md/livestock-systems.md#Movement, processing, and reportables`: "Processor acceptance requires welfare score 50; non-processor live and cull outlets can settle below that score with a welfare discount rather than a universal minimum gate."

## The curve (probe, seed 1)

Calling `welfarePremiumMultiplier` directly:

| score | 0 | 30 | 49 | 50 | 65 | 66 | 85 | 100 |
|-------|---|----|----|----|----|----|----|-----|
| multiplier | 0.900 | 0.960 | 0.998 | 1.000 | 1.000 | 1.002 | 1.046 | 1.080 |

The below-50 band is a genuine cash haircut (up to -10%), but it is very shallow near the floor: at 49 it is only -0.2%, at 45 -1%.

## Where the band is applied

| Outlet | Evidence | Band applied? |
|--------|----------|---------------|
| `sell_product` (product sale) | `registry-livestock-sales.ts:1073` -> `1226-1245` | Yes |
| `manage_livestock action:sell` | `registry-livestock.ts:2794-2801` | Yes |
| Auction (`manage_livestock action:auction`) | `registry-livestock-depth.ts:411-423` | Yes |
| `send_to_processing` | `livestock-processing.ts:1140` via `markets.ts:1806-1833` | Yes |
| Processor delivery (`manage_livestock action:processor_delivery`) | `registry-livestock-depth.ts:786-798` | Yes |
| `sell_direct` (livestock product) | delegates to `sellLivestockProduct`, `market-channels.ts:1021` | Yes |
| `cull_livestock` | `animal-care.ts:1047-1086` | **No** |

## Findings in this stage

### F4 (Medium) - `cull_livestock` settles without the welfare band

`cull_livestock` (`src/farmbench/tools/registry/animal-care.ts:980-1151`) computes `transportWelfare({..., welfareScore: herdWelfare(state, herd).score})` (`1047-1052`) and then `payoutCents = priceCentsPerHead * headCount * transport.payoutMultiplier` (`1084-1086`). But `transportWelfare` (`src/farmbench/engine/livestock-welfare.ts:328-374`) never uses `welfareScore` in `payoutMultiplier`: the multiplier is built from `conditionMultiplier`, `shrinkPct` and `mortalityPct` (`354-366`), and `welfareScore` only feeds the informational `welfareDelta` (`370`). `cull_livestock` never calls `welfarePremiumMultiplier`.

Fixed-seed probe P8 (seed 1, same herd H-001, 1 head):

```
cull_livestock                -> priceCentsPerHead 120, payoutCents 116   (120 x 0.97 transport)
manage_livestock action:sell  -> priceCentsPerHead 124 (= round(120 x 1.034)), netRevenueCents 118
```

The 120c base is identical; only the second outlet applies the welfare band. This contradicts the documented "cull outlets ... settle ... with a welfare discount" for the non-processor band and makes `cull_livestock` a welfare-blind escape hatch (it is also the `enablingTool` advertised by `get_cull_quote`, `quotes.ts:477`).

**Fix:** in `cull_livestock`, multiply `payoutCents` by `welfarePremiumMultiplier(herdWelfare(state, herd).score)` (or route it through the shared `cullQuoteForHerd` + band seam) and publish `welfareScore`/`welfareMultiplier` in the result.

### F10 (Low) - the below-floor discount is shallow enough to be profitably ignored

At 49 the band is -0.2%, at 40 -4%, at 30 -4% (the "poor" band edge). Daily feed/water/care has real cost, so an agent optimising cash could rationally let a herd slide just under 50 at non-processor outlets. The processor floor is the only hard consequence. This is a calibration observation, not a wiring bug.

**Fix (deliberate, hash-affecting):** either widen the below-50 curve (e.g. 0.75 at 0) or publish the discount explicitly in every sale result so the agent sees the number it paid. Do not change silently: it moves golden hashes.

## Verdict for the stage

**Partial.** The penalty is real in five settlement paths and at the processor gate, but `cull_livestock` omits it and the curve is shallow. A below-50 herd is priced with a discount almost everywhere - not everywhere, and not steeply.
