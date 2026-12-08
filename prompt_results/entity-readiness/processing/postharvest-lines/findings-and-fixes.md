# Postharvest lines - findings and fixes

## PH-A - Graded-lot sale gate is not enforced at every outlet
- Severity: High
- Evidence: source-verified
- Location: `src/farmbench/tools/registry/market-channels.ts:784-803` (gated) vs `src/farmbench/tools/registry/markets-tool-sell-spot.ts:734` and `src/farmbench/engine/elevator.ts` (ungated)
- Why: `gradedLotSaleGate` is called only by `sell_direct` and `community.ts:437`. `sell_spot`, the elevator and `sell_product`'s crop redirect never check `gradedSpoiled` or the withdrawal, so an expired or held graded lot can still be sold.
- Re-verified: the only `gradedLotSaleGate` call sites are `market-channels.ts:787` and `community.ts:437`; `sell_spot` settles via `settledLotPriceCents` (`markets-tool-sell-spot.ts:607-650`) and `elevator.ts` has no graded-lot gate (source-verified).
- Fix: call `gradedLotSaleGate` in `sellSpotLot` (or in a shared pre-sale helper used by spot/elevator/logistics/Night) and return `EXPIRED_PRODUCT`/`WITHDRAWAL_ACTIVE` with an enabling tool.
- Fix assessment: Valid as written, with one addition - the `sell_product` crop redirect (`markets.ts:853-913`) hands the lot to the crop tools, so gating `sellSpotLot` covers spot but the elevator and any logistics/Night settlement path must be included in the shared helper.
- Positive regression: a `gradedSpoiled` lot is rejected on `sell_spot`, `sell_direct` and elevator with the same code.
- Negative regression: a fresh graded lot still sells at `gradedLotPriceCentsPerKg` on every outlet.

## PH-B (Medium -> Low) - The 7-day processing window is conflated with shelf life
- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/postharvest.ts:160-185`
- Why: `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` is a capacity day-key retention window capped to 3 keys (`POSTHARVEST_MAX_RETAINED_DAY_KEYS`), while shelf life is `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7`. Treating them as one constant hides that capacity history is truncated to 3 days.
- Correction: current source already keeps them distinct and documents each: `POSTHARVEST_PROCESSING_WINDOW_DAYS` (`postharvest.ts:162-167`) feeds only `pruneProcessedDays` (`:294-321`), `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (`:179-185`) is stamped on graded lots (`:592`) and read by Night/spoilage (`:676-697`; `observe-alerts.ts:2078-2081`), and the 3-key prune is an intentional invariant bound (`invariants-extra.ts:138-146`). The conflation was in the prompt, not the code. The residual gap is readout only: neither window constant is exposed by `get_postharvest_status`.
- Fix: rename or document the two constants distinctly; expose both in `get_postharvest_status`.
- Positive regression: capacity counters older than 3 day keys are pruned without affecting the 7-day graded shelf life.
- Negative regression: a graded lot at day 7 still spoils even though its capacity day key was pruned.

## PH-C - Premium is recognised as income before sale
- Severity: Medium
- Evidence: source-verified
- Location: `src/farmbench/engine/postharvest.ts:557-560,618-630`
- Why: processing debits inventory and credits `other_income` for the premium, so NAV/equity rises even if the lot later spoils or sells below book.
- Re-verified: `premiumCents = processedValue - valuePerKg*keptKg` (`postharvest.ts:557-560`) and the ledger credits `other_income` for it at processing time (`:618-631`) (source-verified).
- Fix: capitalise the premium into inventory only, and recognise income at sale; or reverse the premium on spoilage.
- Positive regression: a graded lot sold above book realises the premium once.
- Negative regression: a graded lot that spoils posts a write-down that includes the premium, leaving no residual income.

## [INVALIDATED] PH-D - Shelf-life age is not in the status payload
- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/tools/registry/crop-animal-expansion.ts:142-180`; `src/farmbench/engine/observe-alerts.ts:2049-2092`
- Why: aged graded lots are only surfaced through alerts.
- Invalidated: `get_postharvest_status` now returns a `gradedLots` array with `gradeAgeDays`, `shelfLifeDays`, `spoiled` and `enablingTool` (`crop-animal-expansion.ts:168-193`), so a caller polling only status does see age and shelf life. Reason: fixed in current source.
- Residual: the payload does not print the grade label or the remaining days (only age and shelf life), which the enhanced FG-E in the flower-grading report still tracks.

## PH-E - The line family has five kinds, not four
- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/postharvest.ts:45-101`
- Why: `flower_grading` is a fifth `POSTHARVEST_LINES` kind sharing the 8-line cap, so the cap does not bound only the four prompt lines.
- Re-verified: five kinds at `postharvest.ts:45-101`; the single 8-line cap is at `:160,367-369` (source-verified).
- Fix: document the fifth kind or split its cap.
- Positive regression: the eight-line cap counts all five kinds correctly.
- Negative regression: building eight lines including `flower_grading` is accepted; the ninth is rejected.

## New findings (enhancement pass)

## NEW-01 - Labour rate is documented per minute but applied per hour (÷60)
- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/engine/postharvest.ts:187-193` (constant doc) vs `:527-532` (formula)
- Why: `POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30` is documented as cents per minute, but `labourCents = labourMinutesPerKg × consumedKg × 30 / 60`. For `wash_pack` (0.8 min/kg) the line charges 0.4 ¢/kg instead of 24 ¢/kg - a 60× understatement. This can flip the line's economics: `wash_pack`'s premium is 18% of lot value (e.g. 18 ¢/kg on 100 ¢/kg produce), which is below the documented-rate labour of 24 ¢/kg but far above the charged 0.4 ¢/kg. The same ÷60 pattern exists in value-added processing (`value-added-processing.ts:298-305,743-748`), so this shares a root cause with the freezing-line report's NEW-01; a fix must change both or neither.
- Fix: Either rename both constants to `..._CENTS_PER_HOUR` (keeping the ÷60) or drop the ÷60 and recalibrate the rates/premiums so a conforming pass stays in the documented band. Add one unit test pinning the formula.
- Positive regression: a 1,000 kg `wash_pack` pass at 0.8 min/kg posts labour = 1,000 × 0.8 × 30 = 24,000 ¢ at the documented per-minute rate.
- Negative regression: energy stays `energyCentsPerKg × consumedKg`; zero consumed kg posts zero labour; changing the postharvest rate does not move the value-added band.

## Enhancement pass summary

- PH-A: **Confirmed** (High). Gate still only on `sell_direct`/`community`; fix assessment adds elevator/logistics scope.
- PH-B: **Corrected** (Medium -> Low). Constants are already distinct and documented; only the status readout gap remains.
- PH-C: **Confirmed** (Medium). Premium still credited to `other_income` at processing.
- PH-D: **Invalidated**. Status now reports graded-lot age, shelf life, spoiled and enabling tool (`crop-animal-expansion.ts:168-193`).
- PH-E: **Confirmed** (Low). Five kinds share the 8-line cap.
- NEW-01: **New** (Medium). Labour unit ÷60, shared with the freezing-line report.
- Original 5 findings: 3 confirmed, 1 corrected, 1 invalidated. Enhanced counts (active): Critical 0 - High 1 - Medium 2 - Low 2 (5 findings; PH-D retained in the document as invalidated).
- Evidence classes: source-verified for every disposition. No runtime probe; economic result stays not verifiable.
