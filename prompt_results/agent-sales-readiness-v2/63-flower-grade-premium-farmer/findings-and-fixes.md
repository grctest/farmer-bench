# Findings and fixes - 63 flower-grade-premium-farmer

Severity: Critical = core-loop blocker, state corruption, harness crash or money mint. High = advertised capability dead, materially misleading, economically exploitable or major compliance gap. Medium = partial mechanic, hidden state or material agent friction. Low = localized schema/doc/helper drift.

Counts: Critical 0, High 0, Medium 1, Low 4. Enhancement pass: 4 confirmed, 1 corrected (F63-1 scope), 0 invalidated, 1 new Low -> totals Critical 0, High 0, Medium 1, Low 5.

---

## F63-1 (Medium, scope corrected) - Buyer standing is applied twice to a direct sale

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:1095` (`directSalePriceCents` with standing) and `:1113` (`counterpartyScore: standing` -> `reputationPriceMultiplier`, `src/farmbench/engine/reputation.ts:109`).
- **Why it matters:** The grade-adjusted price is multiplied by the channel premium scaled by standing and then by the reputation multiplier. The effective standing elasticity is the product, so the standing premium is larger than any published band and depends on two curves that can drift apart.
- **Fix:** Do not pass `counterpartyScore` when the channel price already embeds standing; keep one authority for standing-to-price.
- **Positive regression:** at standing 90 the settled unit price equals `base * (1 + headline*(90/100)/100)` to the cent.
- **Negative regression:** a caller-supplied standing/price alias cannot change the result (already guarded by `ignoredArgs`).
- **Correction (scope):** the second application is conditional - `counterpartyScore` is passed only when a prior persisted standing exists for the channel (`market-channels.ts:1111-1113`). The `standing` score already blends the reputation score (`buyer-standing.ts:115-118`), so the same score is multiplied twice.
- **Cross-report:** the same root cause is reported as `F61-4` in `61-flower-bouquet-value-added-farmer`. Apply one fix at the shared site so the two reports do not diverge.

## F63-2 - Audit prompt premise is stale: florist grades are in the canonical table

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/grade-discounts.ts:61-64`.
- **Why it matters:** The prompt claims all four florist grades fall to the 5% default. They do not. Reporting that would be false.
- **Fix:** Update the prompt/design text; no source change.
- **Positive regression:** a test asserts every `FLOWER_GRADES` entry exists in `GRADE_DISCOUNTS`.
- **Negative regression:** adding a grade to `FLOWER_GRADES` without a haircut fails.
- **Re-verified:** `src/farmbench/engine/grade-discounts.ts:61-64` (source-verified): `florist_a: 0`, `florist_b: 0.08`, `florist_c: 0.22`, `cull: 0.65`. Still true.

## F63-3 - Prompt names `florist_cull`, but the grade key is `cull`

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/flower-contract.ts:33` (`FLOWER_GRADES` ends in `cull`).
- **Why it matters:** A dispatcher probe using `florist_cull` would miss the table and silently take the 5% default, producing a misleading audit result.
- **Fix:** Correct the prompt to `cull` (or add an explicit alias if a real external contract uses `florist_cull`).
- **Positive regression:** `persistedFlowerSaleGrade` returns `cull` for a cull lot.
- **Negative regression:** an unknown grade label is floored to `cull`, not priced as premium.
- **Re-verified:** `src/farmbench/engine/flower-contract.ts:33-38` (source-verified): `FLOWER_GRADES = florist_a, florist_b, florist_c, cull`. Still true.

## F63-4 - `settle_florist_demand` silently drops caller grade/premium aliases

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/diversification.ts:620`.
- **Why it matters:** The lens requires caller aliases to be reported as ignored. This tool reports price/headroom keys but drops `grade`, `gradeId` and `premiumCents` without any echo, so an agent cannot tell its input was discarded.
- **Fix:** Add those keys to the `ignoredArgs` filter.
- **Positive regression:** passing `grade:'florist_a'` on a `florist_c` settlement returns `ignoredArgs:['grade']` and the `florist_c` price.
- **Negative regression:** no alias changes the settled price.
- **Re-verified:** `src/farmbench/tools/registry/diversification.ts:620-626` (source-verified): the ignored list is `headroomBunches, demandCapBunches, capacityBunches, priceCents, price`; `grade`, `gradeId` and `premiumCents` are still silently dropped.

## F63-5 - `gradeMultiplier` docstring claims unknown grades stay neutral, but they get 0.95

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-sale-paths.ts:736`.
- **Why it matters:** The doc says unknown grades are neutral (1.0); the code applies the 5% default discount. A caller relying on the documentation gets a 5% haircut.
- **Fix:** Either return 1 for unknown grades or correct the docstring to say unknown grades take the default haircut.
- **Positive regression:** a documented unknown grade resolves to the documented multiplier.
- **Negative regression:** known florist grades are unchanged.
- **Re-verified:** `src/farmbench/engine/market-sale-paths.ts:735-740` (source-verified): the docstring says unknown grades stay neutral, but `GRADE_MULTIPLIERS[grade] ?? 1 - gradeDiscountRate(grade)` applies the 0.05 default. Still true.

## New findings (enhancement pass)

## NEW-01 - Direct-sale grade eligibility bypasses the canonical flower grade reader

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:126-150` (`directSaleEffectiveGrade` returns `lot.grade ?? ''` for flowers) versus `src/farmbench/engine/flower-quality.ts:240-255` (`persistedFlowerSaleGrade`).
- **Why it matters:** The direct outlet gates and settles from `lot.grade`, while the florist-demand settlement, the value-added status and the cull-disposal paths use `persistedFlowerSaleGrade`, which falls back to the persisted `flowerQuality` snapshot and floors to `cull`. A flower lot whose grade lives only in the snapshot is refused `UNACCEPTED_GRADE` at the florist channel even though the canonical reader has a valid grade. Two readers for one truth will drift.
- **Fix:** Resolve the direct-sale flower grade through `persistedFlowerSaleGrade` (keep the mycotoxin downgrade for non-finished sales).
- **Positive regression:** a snapshot-only `florist_b` lot is accepted by `florist_direct`; a `cull` lot is refused.
- **Negative regression:** a caller `grade` alias still cannot change the outcome, and a mycotoxin-suspect lot still settles at `sample`.

## Enhancement pass summary

- `F63-1` Confirmed (Medium) with corrected scope (conditional second application; shared score; duplicate of F61-4).
- `F63-2` Confirmed (Low).
- `F63-3` Confirmed (Low).
- `F63-4` Confirmed (Low).
- `F63-5` Confirmed (Low).
- `NEW-01` New (Low): direct-sale grade eligibility bypasses `persistedFlowerSaleGrade`.
- Totals: confirmed 4, corrected 1, invalidated 0, new 1.
