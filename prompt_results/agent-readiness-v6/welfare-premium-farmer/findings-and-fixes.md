# Findings and fixes - welfare premium farmer

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**; all findings are **source-verified** unless labeled.

**Counts: Critical 0, High 0, Medium 4, Low 2.**

WP-03 is resolved in current source (`DELIVERY_WELFARE_FLOOR = WELFARE_MINIMUM_STANDARD`, `livestock-processing.ts:481`) and is not re-listed as open.

---

## WP-04 (Medium) - Below the buyer minimum a herd still sells at 0.9-1.0 on direct and auction outlets

- Evidence class: source-verified.
- Where: `src/farmbench/engine/livestock-welfare.ts#welfarePremiumMultiplier` (`77-93`), applied at `src/farmbench/tools/livestock/registry-livestock.ts:2794-2801` and `registry-livestock-depth.ts:410-416`; the hard floor exists only at `src/farmbench/engine/livestock-processing.ts:973-974`.
- Why: the multiplier below `WELFARE_MINIMUM_STANDARD` is `0.9 + score/min*0.1`, so a `cruel` herd (score 0) still receives 0.9x at the ring or direct sale; only processor delivery refuses. The "welfare gate" therefore does not gate the two main live-animal outlets, and the persona earns its premium without ever clearing the standard.
- Fix: apply `meetsMinimumStandard` as a gate (or a much steeper discount) in the direct-sale and auction handlers, consistent with the processor floor, or publish the discount curve as the intended policy and stop calling it a gate.
- Positive regression: a herd at score 20 is refused (or heavily discounted) at every live-animal outlet and the refusal names `get_welfare_report`.
- Negative regression: an `excellent` herd still receives its capped premium and sells.

## WP-05 (Medium) - Auction transport can violate welfare without recording a violation

- Evidence class: source-verified.
- Where: `src/farmbench/tools/livestock/registry-livestock-depth.ts:410-470` (transport computed, no violation record) versus `src/farmbench/tools/livestock/registry-livestock.ts:2927-2929`, `registry/markets.ts` processor path and `registry/animal-care.ts:1076`.
- Why: `transportWelfare` returns `violation: true` for a critical score or a long poor-condition journey; sell, cull and processor delivery record it, the auction applies only the payout multiplier. The buyer-visible compliance record depends on which outlet the agent picks.
- Fix: in the auction branch, call `recordWelfareViolation(gate.state, herd.id)` when `transport.violation` before settlement (mirroring `sellLivestock`).
- Positive regression: a poor 12-hour auction transport produces one welfare violation record.
- Negative regression: a careful short auction transport records none and the price is unchanged.

## WP-06 (Medium) - Caller-declared transport condition and hours price the sale

- Evidence class: source-verified.
- Where: `transportWelfare` inputs from `registry-livestock.ts:2859-2910`, `registry-livestock-depth.ts:346-369`; `transportWelfare` (`livestock-welfare.ts:331-377`).
- Why: condition and hours are caller strings/numbers; declaring `careful` and `0` hours yields the 1.02 price multiplier, zero shrink and zero mortality regardless of the real destination distance. No live-animal outlet derives the journey from the order destination (unlike the CDL gate, which derives distance from persisted state at `registry-work-order-activation.ts:549`).
- Fix: derive hours from the settlement destination distance (same table as freight/CDL) and derive condition from the herd's own welfare/health state, treating caller values as ignored and echoed.
- Positive regression: a distant elevator sale carries the derived hours even when the caller sends `transportHours: 0`.
- Negative regression: two sales to the same destination with the same herd quote the same transport score.

## WP-07 (Medium) - Manual calving paths bypass the Night gestation authority

- Evidence class: source-verified.
- Where: `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#parturitionLivestock` (`1460-1575`) and `#assistBirthLivestock` (`762-...`) versus `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` (`295-344`) and `src/farmbench/engine/livestock-tick.ts:1780-1862`.
- Why: the Night path rolls gestation loss, uses the fractional litter accumulator and stamps swine farrowing; the two manual paths round the litter, never roll loss and do not stamp the farrowing date (the sow re-breeding interval reads it). A manual calving therefore avoids the pregnancy-loss risk and can re-breed a sow early.
- Fix: extract one engine calving settlement (loss roll, litter accumulator, dystocia, farrowing stamp, colostrum, birth movement) and call it from all three paths.
- Positive regression: a manual calving can lose the pregnancy and a sow's farrowing date is stamped so the interval gate applies.
- Negative regression: a manual calving before the due date still returns `NOT_DUE`.

## WP-08 (Low) - Bedding staleness is scored only for poultry litter

- Evidence class: source-verified.
- Where: `src/farmbench/engine/livestock-welfare.ts:149-157`.
- Why: `isLitter` is true only for layer/broiler; every mammal receives the full bedding score of 10 even when `careStatus.lastBeddingDays` is very stale, so a welfare component advertised for all housed animals only bites for poultry.
- Fix: score bedding staleness for all housed species from the same care ledger (with species-specific tolerances if needed).
- Positive regression: a dairy herd with 30-day-old bedding loses bedding points and reports `stale bedding`.
- Negative regression: fresh bedding keeps the full score for poultry and mammals.

## WP-09 (Low) - Welfare space score uses the global species cap, not the assigned housing capacity

- Evidence class: source-verified.
- Where: `src/farmbench/engine/livestock-welfare.ts:101-110` (`HERD_HOUSING_CAPS`), versus `src/farmbench/engine/housing.ts#checkHousingCapacity` (`672-689`).
- Why: the crowding score is computed against a fixed species constant, while the housing gate uses the barn's own `capacityHead`. A herd legally inside a large barn can be scored 'overstocked' by the global cap, and a herd in a small barn is not penalized by the housing's real limit.
- Fix: derive the density denominator from the assigned housing's `capacityHead` when one is assigned, falling back to the species cap.
- Positive regression: 80 cows in a 200-head barn score adequately rather than overstocked; 80 in a 60-head barn (if reachable) report overstocked.
- Negative regression: a herd with no housing keeps the species-cap behavior.
