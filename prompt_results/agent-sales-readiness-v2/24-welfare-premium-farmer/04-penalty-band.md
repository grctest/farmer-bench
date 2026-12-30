# 04 — Penalty band: does a score below 50 apply a real penalty?

Stage question: is a score below `WELFARE_MINIMUM_STANDARD` (50) a real cash
penalty at settlement, or just a label?

## Source trace

`welfarePremiumMultiplier` (see [03-premium-helper.md](03-premium-helper.md))
returns, for `score < 50`:

```ts
Math.round((0.9 + (bounded / WELFARE_MINIMUM_STANDARD) * 0.1) * 1000) / 1000
```

So the band maps 0 → 0.900, 25 → 0.950, 43 → 0.986, 49 → 0.998, 50 → 1.000.
Every live sale path in [03-premium-helper.md](03-premium-helper.md) applies this
multiplier (`sellLivestockProduct` settlement stage, `sellLivestock` live-head,
`auction`, `processorDeliveryAcceptance`, `processorTransportSettlement`), so a
sub-50 herd is repriced wherever it sells.

## Runtime evidence (`--seed 1`, arms `SELL_LOW` / `PROCESSOR_LOW`)

The probe patches `H-001` into a genuine below-50 state (before the sale call):

```
score 43, band "poor", meetsMinimumStandard false, premiumMultiplier 0.986
components: space 10, housing 12, health 8, bedding 3, scc 10, care 0, procedure 0.5
issues: ["overstocked","confined","low health","stale bedding","care overdue"]
```

Then the normal public sale tools run unchanged:

| arm | sale | welfareScore | multiplier | revenue / cash |
|---|---|---|---|---|
| `SELL_HIGH` | 12 eggs | 87 | 1.05 | 336 revenue, +335 cash |
| `SELL_LOW` | 12 eggs | 43 | 0.986 | 316 revenue, +315 cash |
| `PROCESSOR_LOW` | `send_to_processing` 10 head | 43 | — | `DELIVERY_REJECTED` |

The below-50 eggs sale pays **316c vs 320c base** — the penalty exists and is
applied at settlement, but it is only 1.4% at score 43.

## Verdict: partial — the band is real but nearly flat

- **Works.** The negative band is live, not a label: score 43 lowered revenue
  from 320 to 316 and cash from 320 to 315 on the same lot; at the processor
  the same score is rejected outright (see
  [05-minimum-standard.md](05-minimum-standard.md)).
- **Finding H-1 (high, calibration).** The penalty curve is almost flat:
  a herd 1 point below the standard (49) is discounted **0.2%**, and a herd at 0
  gets the full 10%. The step from 49 (0.998) to 65 (1.0) is effectively
  invisible to an agent comparing sale quotes, so "below 50 penalizes" is
  economically weak unless the agent also hits the processor floor.
  Fix: steepen the band, e.g. `0.85 + (score / 50) * 0.12` (0.85 → 0.97) or a
  stepped curve (`<30: 0.80`, `30–49: 0.90–0.97`), and publish a band table in
  `lat.md/livestock-systems.md#Welfare and husbandry`.
- **Finding M-3 (medium, reachability).** A 60-head, correctly spaced layer
  flock cannot reach the penalty band through care neglect alone: the floor is
  space 25 + housing 12 + scc 10 + bedding 3 + health 0 + care 0 = 50 exactly.
  Crossing below 50 requires overstocking (`space → 0–10`), a high-SCC dairy
  herd, or a negative procedure record. In the seed-1 window the penalty band is
  therefore only reachable by a deliberately overstocked herd (the probe's
  `head: 1400` patch).
  Fix: either lower the space ceiling contribution for confinement/overstock
  (e.g. drop `housingScore` for `confined` from 12 to 8) or raise
  `WELFARE_MINIMUM_STANDARD` relative to the achievable floor; document the
  reachable range beside the constant.
- **Finding L-1 (low, observability).** The pre-sale `sales.saleableLots` quote
  does not include the welfare multiplier either way (see
  [03-premium-helper.md](03-premium-helper.md)); the agent sees only the herd
  `premiumMultiplier`. A below-50 multiplier is easy to miss.
