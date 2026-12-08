# Findings and fixes - welfare-premium farmer

Ranked. Source-verified. No runtime probe was run.

## Summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Medium | 2 -> 3 |
| Low | 2 |

---

## WP-50-A

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-welfare.ts#farmMeetsWelfareStandard`
  (286-288), `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
- **Why:** `farmMeetsWelfareStandard` is called only by certification (`certifications.ts:395`) and
  the processor/auction depth path (`registry-livestock-depth.ts:581-592`, `:871`). The primary
  live-head `manage_livestock sell` and `sell_product` outlets apply `welfarePremiumMultiplier`
  but never reject a herd below `WELFARE_MINIMUM_STANDARD`; `livestockSaleGate` has no welfare
  branch. A herd in the `cruel` band can still be sold (at ~0.9x) rather than blocked, so the
  "buyer-standard" advertised by the welfare report is not the gate the agent might infer.
- **Re-verified:** `livestock-welfare.ts:286-288` (flag), `certifications.ts:395` (only gating
  caller), `registry-livestock-depth.ts:577-595` (per-herd score gates; `farmCompliant` is only
  reported at `:871`), `livestock-sale-gate.ts` (imports `procedureSaleMultiplier` at `:45`; no
  welfare branch). Confirmed Medium (source-verified).
- **Fix assessment:** Needs improvement. `livestockSaleGate` is shared by live-animal **and**
  livestock-product outlets, so a blanket `WELFARE_BLOCK` would also stop milk/egg sales from a
  below-standard herd. Scope the rejection to live-head outlets (or the herd's own sale path) and
  include an enabling tool plus a recovery path; otherwise take the documentation branch.
- **Exact fix:** add a welfare check to `livestockSaleGate` (reject below
  `WELFARE_MINIMUM_STANDARD` with `WELFARE_BLOCK`, `enablingTool: 'manage_livestock'`), or explicitly
  document that the standard is a price signal only and make the processor floor the sole hard gate.
- **Improved fix:** apply the rejection only on live-head sale paths (the herd's own sell/auction/
  processor route), never on shared livestock-product outlets; keep the price multiplier on product
  sales, and add `enablingTool` plus a documented recovery path. Regression: a below-standard herd's
  live sale is blocked with no head/cash change; milk from the same herd still settles at the
  discounted multiplier; a herd raised above the minimum sells normally.
- **Positive regression:** herd at welfare 40, call `sell`; assert either a `WELFARE_BLOCK` with an
  enabling tool or a documented discount, and no cash/head change on rejection.
- **Negative regression:** herd at welfare 80 sells at the premium multiplier and removes exactly the sold head.

---

## WP-50-B

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-welfare.ts#WELFARE_MAX_PREMIUM` (30),
  `#welfarePremiumMultiplier` (77-93)
- **Why:** the maximum welfare premium is 8% (`WELFARE_MAX_PREMIUM = 0.08`) while a herd at score 0
  still receives 0.9x - a floor of only a 10% haircut. The entire economic edge of a
  "welfare-premium" persona is therefore at most +8%, which may be smaller than the care, bedding,
  housing and procedure costs the score rewards. This is an economic-design concern, not a
  correctness bug, but it materially limits persona viability.
- **Re-verified:** `livestock-welfare.ts:27-30` (`WELFARE_PREMIUM_FLOOR` 65,
  `WELFARE_MAX_PREMIUM` 0.08) and `:77-93` (score 0 = 0.9, score 50 = 1.0, score 100 = 1.08).
  Confirmed Medium; arithmetic is source-verified (the profitability question is not).
- **Fix assessment:** Valid as written. This is a calibration/product decision, so the
  regression should pin the published band curve rather than a single seed.
- **Exact fix:** either raise `WELFARE_MAX_PREMIUM` / lower the below-standard floor after
  calibration, or publish the expected premium-vs-cost curve so the agent can decide when welfare
  investment pays.
- **Positive regression:** compare a top-band herd's revenue to a poor-band herd's for the same
  weight and day; assert the spread matches the documented band curve.
- **Negative regression:** assert a herd exactly at `WELFARE_MINIMUM_STANDARD` gets multiplier 1.0.

---

## WP-50-C

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-processing.ts#DELIVERY_WELFARE_FLOOR` (481)
- **Why:** the prompt's open note cites a local `PROCESSOR_WELFARE_MINIMUM` that duplicates the
  canonical floor. That symbol no longer exists; the current owner is `DELIVERY_WELFARE_FLOOR`,
  which aliases `WELFARE_MINIMUM_STANDARD` (`livestock-constants.ts:7`). The duplication concern
  (WP-03) is resolved, but the prompt note is stale.
- **Re-verified:** `livestock-processing.ts:481` (`DELIVERY_WELFARE_FLOOR =
  WELFARE_MINIMUM_STANDARD`), `livestock-constants.ts:7` (= 50); a grep for
  `PROCESSOR_WELFARE_MINIMUM` returns no matches. Confirmed Low (source-verified).
- **Exact fix:** none required in code; update the persona note. If a local literal is ever
  reintroduced, import the canonical constant.
- **Positive regression:** assert `DELIVERY_WELFARE_FLOOR === WELFARE_MINIMUM_STANDARD`.
- **Negative regression:** changing the canonical constant must change the processor floor.

---

## WP-50-D

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-welfare.ts#farmWelfare` (243-283) vs
  `#herdWelfare` (96-227)
- **Why:** the buyer-standard flag uses a head-weighted farm average while the sale premium uses a
  single herd's score. A farm with one excellent and one cruel herd can pass the farm standard
  (`averageScore`) while the cruel herd still sells at a discount, or fail it while the excellent
  herd earns the top premium. The report's `minimumScore` already exposes this, but the flag and the
  multiplier are not driven by the same value.
- **Correction (enhancement pass):** the flag is not average-based. `farmMeetsWelfareStandard`
  returns `farmWelfare(state).belowStandardCount === 0` (`livestock-welfare.ts:280`, `:286-288`),
  i.e. every herd must clear the minimum; `averageScore` is only reported. So only the second half
  of the original scenario holds: the farm flag can fail because of one cruel herd while an
  excellent herd still earns its own premium. `minimumScore` and the flag are therefore already
  aligned in substance. Re-graded Low (documentation/aggregation ambiguity, not a live miscompute).
- **Fix assessment:** Valid with corrected wording - document that the flag is an all-herds
  minimum, or compute it explicitly from `minimumScore`.
- **Exact fix:** document that `farmMeetsWelfareStandard` is an average-based certification signal,
  or compute the flag from `minimumScore` to match the per-herd premium authority.
- **Improved fix:** document (or rename) the flag as an all-herds minimum - it already is
  `belowStandardCount === 0` - and do **not** describe it as average-based; if a farm-average signal
  is wanted for the premium, publish it separately from the buyer standard.
- **Positive regression:** two herds at 90 and 40; assert the flag is consistent with the documented
  aggregation and the 40 herd's multiplier reflects its own score.
- **Negative regression:** all herds at 80; assert flag true and each premium equals the band value.

---

## New findings (enhancement pass)

## NEW-01

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-welfare.ts#herdWelfare` (`:101-110`) vs
  `src/farmbench/engine/housing.ts#checkHousingCapacity` (`:584-601`) and
  `#housingOccupancy` (`:564-578`)
- **Why:** the welfare space score computes `density = herd.head / HERD_HOUSING_CAPS[speciesId]`,
  a species-wide buy-side cap, and never consults the assigned housing structure's
  `capacityHead`. Actual housing capacity is enforced only when animals are moved in
  (`registry/housing.ts:395`, `registry-livestock-sales.ts:1768`, `poultry.ts:357`). Consequences:
  a herd packed to its barn's capacity can score the full 25 space points (density far below the
  species cap), while a herd at the species cap in ample housing is flagged `overstocked`. The
  welfare index the premium and buyer standard both read is therefore blind to the crowding that
  housing actually models.
- **Exact fix:** when `herd.housingId` resolves to a housing record, use that structure's
  occupancy/capacity (e.g. `housingOccupancy(state.housings, state.livestock)` and
  `capacityHead`) as the density denominator, falling back to `HERD_HOUSING_CAPS` only for
  unassigned herds; feed the same ratio to the tick's overstocking penalty.
- **Positive regression:** a small barn at full capacity with head below the species cap yields a
  reduced space score and an `overstocked` issue.
- **Negative regression:** a herd well inside a large barn keeps the current full space score, and
  the unassigned-herd case reproduces today's value exactly.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| WP-50-A | Confirmed (Medium); fix assessed Needs improvement (shared gate scope) |
| WP-50-B | Confirmed (Medium); fix Valid as written |
| WP-50-C | Confirmed (Low) |
| WP-50-D | Corrected (Low): flag is all-herds minimum, not a head-weighted average |
| NEW-01 | New (Medium): welfare space score ignores assigned housing capacity |

Totals: 3 confirmed, 1 corrected, 0 invalidated, 1 new. Runtime not re-probed; all
dispositions are source-verified.
