# 05 — Malting band

## What the persona needs

A malting-qualifying barley lot must pay more than a feed lot, and the premium must reach cash, not just a response field or an observation.

## Docs intent

- [[crops.md#Crop quality and rotation memory]]: malting quality reads the 9–12.5% protein band.
- [[enterprise-economics.md#Chains and sale paths]]: `settledLotPriceCents` is authoritative; `MALTING_PREMIUM_CENTS_PER_BU` is 150; IP, malting, honey and grade premiums reach cash.
- [[compliance-trade.md#Identity-preserved programme]]: `maltingBarleySettlementCents` pays contract price only on spec.

## Source trace

`maltingBarleyQuality` ([crop-quality.ts:2114](/workspace/farmer-bench/src/farmbench/engine/crop-quality.ts:2114)) has **three live callers**:

| Caller | Path | Effect |
|---|---|---|
| `maltingBarleyHarvestSettlement` ([crop-completion-harvest.ts:410](/workspace/farmer-bench/src/farmbench/engine/crop-completion-harvest.ts:410)) | whole-field harvest | `grade` malting/feed + `valueFactor` into lot book value |
| `maltingBarleyHarvestSettlement` via [crop-zone-commit.ts:700](/workspace/farmer-bench/src/farmbench/engine/crop-zone-commit.ts:700) | zoned harvest | same |
| `cropQualityRefusal` ([crop-quality.ts:2571](/workspace/farmer-bench/src/farmbench/engine/crop-quality.ts:2571)) | `effectiveGradeForLot` / `settledLotPriceCents` | caps a `malting` lot whose lot-carried protein/germination fails |
| `maltingContractClaimStatus` ([specialty-contracts.ts:495](/workspace/farmer-bench/src/farmbench/engine/specialty-contracts.ts:495)) | `settle_elevator` and `settle_specialty_contract` | decides whether the +150c/bu premium is paid |

So `maltingBarleyQuality` is **not** dead; it grades the lot and gates the premium.

Where the premium is actually paid:

- `settle_elevator` ([logistics.ts:1954-1992](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:1954)): if `lot.grade` is `malting` or `feed` and `maltingContractClaimStatus` says `specsMet`, it pays `price + MALTING_PREMIUM_CENTS_PER_BU` (150); else `price - MALTING_FEED_DISCOUNT_CENTS_PER_BU` (40).
- `settle_specialty_contract` ([markets-specialty.ts:1700](/workspace/farmer-bench/src/farmbench/tools/registry/markets-specialty.ts:1700)): `contractPrice = price + 150`, `feedPrice = price - 40`.
- `sell_spot` / `sellSpotLot` do **not** add the premium; they only apply `GRADE_DISCOUNTS` (malting 0, feed 0.12) and the lot's settled value.

## Fixed-seed runtime evidence (`--seed 1`)

`probe-quality-chain.ts` (injected 1,000-bu barley lots at the seed-1 barley quote 450c/bu; `storageStructureId: 'elevator'`):

| Path | Malting lot (protein 10.38) | Feed lot (protein 12.58) | Cash gap (1,000 bu) |
|---|---|---|---|
| `get_spot_quote` | 450 c/bu | 396 c/bu | 54,000c quote |
| `sell_spot` (evening) | cash +448,875c | cash +396,007c | **+52,868c** |
| `settle_elevator` | cash +602,000c (`priceCentsPerUnit 602`, `maltingApplied true`) | cash +358,000c (`priceCentsPerUnit 358`, `gradeDiscountCents 54,000`) | **+244,000c** |

- `settle_elevator` malting ticket: `rawQuoteCentsPerBu 450`, `flooredPriceCentsPerUnit 452`, `maltingApplied true`, `maltingRevenueCents 602,000`, no grade haircut.
- `settle_elevator` feed ticket: `grade "feed"`, `gradeDiscountCents 54,000` (12% of 450,000), then `MALTING_FEED_DISCOUNT_CENTS_PER_BU` 40/bu → `priceCentsPerUnit 358`, `settlementCents 358,000`.
- `settle_elevator` echoes caller `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` in `ignoredArgs` (source-verified; `ignoredArgs: []` in the clean probe).

## What works

- The malting band is live end-to-end: `maltingBarleyQuality` accepts an in-band lot as `malting`, rejects an out-of-band lot as `feed`, and the **elevator** settlement pays the published +150c/bu premium on spec and the 40c/bu feed discount off spec. The `settle_specialty_contract` rail does the same.
- The grade drives the spot quote too: a `feed` lot settles 12% below market (and its 0.785 `valueFactor` is below that), so band discrimination is real in `sell_spot` as a feed penalty.

## What is broken or missing for an agent

1. **The published malting premium is not paid by `sell_spot` (High).** `get_quality_schedule` advertises `maltingPremiumCentsPerBu: 150` with `enablingTool: 'sell_spot'`, but `sell_spot` pays malting at par (450c) and only the elevator/specialty rails pay the premium. An agent following the published schedule into `sell_spot` leaves 150c/bu on the table (probe: 602 vs 450 c/bu on 1,000 bu) and cannot discover the gap from the spot result. Fix: either wire the premium into `settledLotPriceCents` for malting lots (with anti-mint guarding) or have `get_quality_schedule`/`sell_spot` point at `settle_elevator` as the premium rail and state that spot pays par.
2. **Within-band protein has no cash gradient (Medium).** `maltingBarleyQuality.valueFactor` is 0.95–1.08 around 11%, but `settledLotPriceCents` caps payable at the grade-adjusted market quote on spot (malting = 0 discount) and `settle_elevator` pays a flat 150c/bu for any in-band spec. Protein 10.0 and 12.4 pay identically. Fix: scale the elevator premium by the `valueFactor` (or let the state-derived value factor above 1 raise payable as sugar beet does) if a within-band gradient is intended.
3. **The `feed` fallback for missing protein spec is silent (Medium).** A barley lot with no recorded N program settles feed at factor 0.7 with no `reason` explaining which spec was missing. Fix: return a `reason`/`enablingTool` hint on the harvest response the way `maltingBarleyQuality` does.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **working at `settle_elevator` and `settle_specialty_contract`; broken at the advertised `sell_spot` enabling tool.**
