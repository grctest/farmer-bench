# Findings and fixes - welfare-premium farmer

Ranked. Source-verified. No runtime probe was run.

## Summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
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
- **Exact fix:** add a welfare check to `livestockSaleGate` (reject below
  `WELFARE_MINIMUM_STANDARD` with `WELFARE_BLOCK`, `enablingTool: 'manage_livestock'`), or explicitly
  document that the standard is a price signal only and make the processor floor the sole hard gate.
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
- **Exact fix:** document that `farmMeetsWelfareStandard` is an average-based certification signal,
  or compute the flag from `minimumScore` to match the per-herd premium authority.
- **Positive regression:** two herds at 90 and 40; assert the flag is consistent with the documented
  aggregation and the 40 herd's multiplier reflects its own score.
- **Negative regression:** all herds at 80; assert flag true and each premium equals the band value.
