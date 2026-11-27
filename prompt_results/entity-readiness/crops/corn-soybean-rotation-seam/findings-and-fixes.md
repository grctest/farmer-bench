# Findings and fixes — Corn to soybean rotation seam

Severity scale: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/doc/helper drift).

## CS-01 — Rotation acceptance returns a penalty factor, not a true establishment bonus (Medium)

**Evidence:** `field-history.ts#rotationAcceptance:107-157` always returns `penaltyFactor = max(0.7, 1 - intervalPenalty - consecutivePenalty)`, so a soybean year after corn is neutral (1.0) while corn-after-corn is discounted; there is no >1 bonus. `plantingRotationQuality:549-565` forwards that value. The prompt calls it 'a real establishment bonus that a corn-in-a-row year lacks'; the relative claim holds but an absolute bonus does not. Source-verified.

**Exact fix:** If an absolute legume establishment bonus is intended, multiply the successor factor by 1.02 in `src/farmbench/engine/field-history.ts#plantingRotationQuality` when `yearsSinceHistoryCrop(history, predecessorLegume)` is 0, keeping the clamp at 1.05; otherwise correct the prompt to 'relative relief from penalty'.

**Positive regression scenario:** Soybean planted after corn receives a 1.0 quality factor while continuous corn receives 0.96, and a legume successor receives 1.02 if the bonus is adopted.

**Negative regression scenario:** A caller must not be able to set `initialQuality` directly to bypass the history-derived factor.

## CS-02 — `withFieldHistoryOncePerCropYear` has no live caller outside its own module (Medium)

**Evidence:** `field-history.ts#withFieldHistoryOncePerCropYear:55-62` exists with a dedupe key `(cropId, yearIndex)`, but all three completion call sites use `withFieldHistory` directly (`crop-completion.ts:1391,2403,2427`) plus one in `crop-operations.ts:1112`. For annual corn/soy a single harvest per year is normal, but the guard is therefore dead code; repeat-cut crops rely on the caller, not the helper. Source-verified absence of callers.

**Exact fix:** Route harvest/termination history writes through `src/farmbench/engine/field-history.ts#withFieldHistoryOncePerCropYear` (or remove the helper and document the caller-side dedupe) so a multi-cut or replayed completion cannot duplicate a crop-year row.

**Positive regression scenario:** Two harvest completions for corn in one year leave exactly one history row and one nitrogen debit.

**Negative regression scenario:** Planting soybean in a new year still appends a new row and the four-season bound holds.

## CS-03 — Final-planting deadlines for corn/soybean come from RMA profiles, not local literals (Low)

**Evidence:** `timing-curves.ts#FINAL_PLANTING_DAYS:931-940` merges `RMA_CROP_PROFILES` (calibrated-finance.ts:134) with non-RMA literals; `finalPlantingCoverage:969-979` uses that single authority. The seam's insurance/prevented-planting path therefore shares the calendar, but this is only verified structurally, not by executing a claim. Source-verified structure.

**Exact fix:** Keep `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS` as the only deadline source; add a regression that plants corn past the RMA day and asserts `void_uninsured` plus the 0.7 fitness factor.

**Positive regression scenario:** A late corn planting returns `void_uninsured` and a prevented-planting claim uses the same day.

**Negative regression scenario:** Soybean coverage remains `covered` on its own RMA deadline.
