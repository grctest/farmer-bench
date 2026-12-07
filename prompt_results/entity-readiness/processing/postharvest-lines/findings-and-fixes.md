# Postharvest lines - findings and fixes

## PH-A - Graded-lot sale gate is not enforced at every outlet
- Severity: High
- Evidence: source-verified
- Location: `src/farmbench/tools/registry/market-channels.ts:784-803` (gated) vs `src/farmbench/tools/registry/markets-tool-sell-spot.ts:734` and `src/farmbench/engine/elevator.ts` (ungated)
- Why: `gradedLotSaleGate` is called only by `sell_direct` and `community.ts:437`. `sell_spot`, the elevator and `sell_product`'s crop redirect never check `gradedSpoiled` or the withdrawal, so an expired or held graded lot can still be sold.
- Fix: call `gradedLotSaleGate` in `sellSpotLot` (or in a shared pre-sale helper used by spot/elevator/logistics/Night) and return `EXPIRED_PRODUCT`/`WITHDRAWAL_ACTIVE` with an enabling tool.
- Positive regression: a `gradedSpoiled` lot is rejected on `sell_spot`, `sell_direct` and elevator with the same code.
- Negative regression: a fresh graded lot still sells at `gradedLotPriceCentsPerKg` on every outlet.

## PH-B - The 7-day processing window is conflated with shelf life
- Severity: Medium
- Evidence: source-verified
- Location: `src/farmbench/engine/postharvest.ts:160-185`
- Why: `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` is a capacity day-key retention window capped to 3 keys (`POSTHARVEST_MAX_RETAINED_DAY_KEYS`), while shelf life is `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7`. Treating them as one constant hides that capacity history is truncated to 3 days.
- Fix: rename or document the two constants distinctly; expose both in `get_postharvest_status`.
- Positive regression: capacity counters older than 3 day keys are pruned without affecting the 7-day graded shelf life.
- Negative regression: a graded lot at day 7 still spoils even though its capacity day key was pruned.

## PH-C - Premium is recognised as income before sale
- Severity: Medium
- Evidence: source-verified
- Location: `src/farmbench/engine/postharvest.ts:557-560,618-630`
- Why: processing debits inventory and credits `other_income` for the premium, so NAV/equity rises even if the lot later spoils or sells below book.
- Fix: capitalise the premium into inventory only, and recognise income at sale; or reverse the premium on spoilage.
- Positive regression: a graded lot sold above book realises the premium once.
- Negative regression: a graded lot that spoils posts a write-down that includes the premium, leaving no residual income.

## PH-D - Shelf-life age is not in the status payload
- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/tools/registry/crop-animal-expansion.ts:142-180`; `src/farmbench/engine/observe-alerts.ts:2049-2092`
- Why: aged graded lots are only surfaced through alerts.
- Fix: add graded-lot age/expiry to `get_postharvest_status`.
- Positive regression: status lists each graded lot's age and remaining shelf life.
- Negative regression: a spoiled lot is still flagged by both status and alert with `dispose_expired_finished_good`.

## PH-E - The line family has five kinds, not four
- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/postharvest.ts:45-101`
- Why: `flower_grading` is a fifth `POSTHARVEST_LINES` kind sharing the 8-line cap, so the cap does not bound only the four prompt lines.
- Fix: document the fifth kind or split its cap.
- Positive regression: the eight-line cap counts all five kinds correctly.
- Negative regression: building eight lines including `flower_grading` is accepted; the ninth is rejected.
