# Stage 4 — Pest interaction

**Verdict: partial / not re-probed.** For the implemented target
(`two_spotted_spider_mite` on soybean) the source shows a real, pest-specific reduction in
harvest quality loss, and a field with no release gets factor `1`. For the prompt's stated target
(`gray_leaf_spot` on corn) there is no interaction at all: the release is refused on corn, and the
profile does not target the disease.

Context (reasoning only; **no run**): seed `'1'`, ruleset `realism_v1`, opening `standard`,
difficulty `standard`, observability `full`, horizon `365` days. No runtime probe was authorized,
so the paired-field outcome below is a proposed regression, not an observed result.

## Trace

| Trace element | Detail | Evidence class |
|---|---|---|
| Tool/schema | `release_beneficials` (release), `scout_field` (read), `harvest_field` (settlement) | source-verified |
| Registration/availability | as stages 1–2 | source-verified |
| Handler | release handler (stage 2); harvest via work-order handlers | source-verified |
| Engine mutation | only the release record; suppression is computed on the fly | source-verified |
| Scheduler/Night caller | agronomy system per field per phase (`agronomy.ts:1715`); harvest completion reads the accumulated quality | source-verified |
| Persisted state | `field.beneficials[]`; `cropStand.qualityHistory` and `cumulativeQuality` | source-verified |
| Observation | `scout_field` returns per-release suppression; the field observation returns the release view | source-verified |
| Ledger/NAV | release expense vs harvest revenue/grade | source-verified path, unmeasured magnitude |

## What the source proves (source-verified)

- `fieldPestQuality` computes the loss from seeded pressure and applies
  `withBeneficials(q) = 1 − (1 − q) × beneficialFactor` (lines 1060–1061, 1086–1088, 1101–1106).
  With `beneficialFactor = 0.75`, 25% of the pest-driven quality loss is removed.
- A field with **no active release** gets `beneficialSuppression(...) = 1` (`beneficials.ts:376–378`),
  so `withBeneficials` is the identity. That is the control arm the stage asks about.
- The factor is pest-specific: `beneficialSuppression` only counts profiles whose
  `targetPestIds` include the queried pest (364–375), and settlement narrows to the
  pressured, crop-relevant guilds (`pestProfileIdsForPressure` + `cropRelevantBeneficialSuppression`).
- `pestQuality` feeds `dailyQualityProduct` as one of six sensitivity-weighted categories
  (`phenology.ts:831–869`; soybean pest weight 0.22, `CROP_STRESS_WEIGHTS`), and harvest settlement
  derives yield, test weight and grade from `cumulativeQuality`
  (`crop-completion-harvest.ts:1383–1387`, `crop-quality.ts#harvestQualityOverlay`).
- The stage gate matters: `two_spotted_spider_mite` is susceptible only in
  vegetative/flowering/grain_fill (`pests.ts:380`). Outside those stages
  `pestProfileIdsForPressure` drops it and settlement applies factor `1`; at `mature` the release
  contributes nothing.

## What is not established

- No paired release/no-release harvest was run, so the size (or sign) of the realized yield/grade
  delta on a fixed seed is **not verifiable from this audit**.
- The prompt's target has no path: `gray_leaf_spot` is a disease on corn (`pests.ts:382–396`) while
  `predatory_mite` targets an insect and `beneficialTargetsCrop` refuses corn
  (`INCOMPATIBLE_BENEFICIAL`, `beneficials.ts:145–147`). Even bypassing the crop gate, the
  suppression for `gray_leaf_spot` would be `1` because the profile does not name it.

## Source-derived arithmetic (bounded, not a run)

- `two_spotted_spider_mite#maxYieldLossPct = 0.3` → `pestQualityFloor` = 0.7 (non-outbreak).
- Maximum daily pest-quality recovery from one release = `(1 − 0.7) × (1 − 0.75) = 0.075`
  (0.1375 under an outbreak, where the floor is 0.45).
- Averaged over a ~150-day soybean season, one 28-day release raises the mean pest category by at
  most `0.075 × 28 / 150 = 0.014`; through the 0.22 pest sensitivity the cumulative-quality index
  gains at most ~0.4%, i.e. a few hundred cents per acre on the 80,500¢/acre catalog ceiling.
- Six releases (168 days, the cap) cover the season and raise the index by at most ~2.4%
  (≈1,900¢/acre at the ceiling; ≈5,400¢ in an all-outbreak best case) against 12,000¢/acre paid.

These bounds use only published constants and assume the pest is at its floor every day, which
overstates the benefit. They cannot prove a dispatcher path succeeds or fails; they bound the
economics (see BEN-10).

## Proposed paired regression (not run)

- Positive: identical opening state, same seed, two soybean fields with identical stands; release
  on field A only during a susceptible stage; harvest both; expect A's `cumulativeQuality`, test
  weight/grade and net revenue to be ≥ B's, with the pest category strictly higher on A while the
  release is active.
- Negative: release `predatory_mite` on a corn field (prompt's target) → `INCOMPATIBLE_BENEFICIAL`;
  and a no-release control's `beneficialSuppression` stays exactly `1`.

## Findings

- **BEN-01 (Medium)** target mismatch.
- **BEN-10 (Medium)** economic viability unproven / bounded negative.
