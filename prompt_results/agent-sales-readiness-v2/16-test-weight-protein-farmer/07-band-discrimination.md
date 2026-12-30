# 07 — Band discrimination

## What the persona needs

Under fixed seed `1`, a low-protein lot and a high-protein lot must actually receive different money at settlement, not just different labels.

## Docs intent

- [[crops.md#Crop quality and rotation memory]]: malting barley quality reads the 9–12.5% protein band.
- [[enterprise-economics.md#Chains and sale paths]]: a grade downgrade always cuts payable cash; `MALTING_PREMIUM_CENTS_PER_BU` (150) and feed discounts reach cash.
- [[crops.md#Engine-authoritative settlement]]: a sample-grade lot always settles at the engine quote.

## Source trace

- `maltingBarleyHarvestSettlement` ([crop-completion-harvest.ts:373](/workspace/farmer-bench/src/farmbench/engine/crop-completion-harvest.ts:373)) sets `factor = malting.valueFactor` (1.08 in band, 0.65-0.8 out of band) and `grade = malting|feed`.
- `settledLotPriceCents` ([market-sale-paths.ts](/workspace/farmer-bench/src/farmbench/engine/market-sale-paths.ts)): payable is the lower of the lot's settled value and the grade-adjusted market quote; feed's 0.12 haircut applies, malting's 0.
- `settle_elevator` ([logistics.ts:1954-1992](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:1954)) adds `MALTING_PREMIUM_CENTS_PER_BU` on spec and subtracts `MALTING_FEED_DISCOUNT_CENTS_PER_BU` otherwise.
- `cropQualityRefusal` ([crop-quality.ts:2558](/workspace/farmer-bench/src/farmbench/engine/crop-quality.ts:2558)) carries lot-carried protein into the settlement gate, so a stale `malting` label cannot survive a failed protein probe.

## Fixed-seed runtime evidence (`--seed 1`)

`probe-quality-chain.ts` (same seed, same barley market quote 450c/bu, 1,000-bu lots):

| Channel | Malting (protein 10.38, germ 96) | Feed (protein 12.58, germ 96) | Cash difference |
|---|---|---|---|
| `get_spot_quote` | 450 c/bu | 396 c/bu | 54 c/bu |
| `sell_spot` | `revenueCents 450,000`; cash 448,875 | `revenueCents 397,000`; cash 396,007 | **52,868c** |
| `settle_elevator` | `settlementCents 602,000`; `priceCentsPerUnit 602` | `settlementCents 358,000`; `priceCentsPerUnit 358` | **244,000c** |

- The malting spot lot is paid at par (`effectivePriceCentsPerUnit 450`); the feed lot is paid at 397c (12% feed haircut: 451 → 397).
- On the elevator rail the gap widens: 452 + 150 = 602 for malting vs (452 × 0.88 = 398) − 40 = 358 for feed.
- The protein band is real: 10.38 is accepted by `maltingBarleyQuality`; 12.58 is rejected as "protein outside malting band (9-12.5%)".

## What works

- The protein band produces a real, cash-settled price gap on every public sale rail.
- There is no path where a `feed`-graded lot settles at the malting price: `cropQualityRefusal` and `settledLotPriceCents` re-check the lot-carried protein/germination.
- The malting premium is observable in the settlement ticket (`maltingApplied: true`, `maltingRevenueCents`, `gradeDiscountCents 0`).

## What is broken or missing for an agent

1. **The gap depends on the rail the agent picks (High).** `sell_spot` yields 52,868c of gap on 1,000 bu; `settle_elevator` yields 244,000c. The prompt's "call the spot-sale tool" path therefore under-pays a malting lot by 150c/bu relative to the published premium. See [05-malting-band.md](05-malting-band.md).
2. **Within-band protein is not discriminated (Medium).** Both a 10.38% lot and a 12.4% lot are `malting` and pay the same 602c/bu at the elevator; only out-of-band (>12.5 or <9) triggers the feed penalty. The `valueFactor` 1.08 is capped by the quote on spot and ignored by the flat premium. Fix: scale the premium by `valueFactor` or expose the within-band gradient in `settle_elevator`.
3. **The low-protein (below-9%) branch is untested on the seed-1 soil (design note).** Opening soil N 95 kg/ha produces 10.05% at 0 applied N, so the only reachable out-of-band case on seed 1 is over-application (protein > 12.5). A low-protein discriminator needs a depleted field; the engine supports it via `soilNSupplyLbAc`.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **working — the protein band produces real cash discrimination; the premium only lands on the elevator/specialty rail.**
