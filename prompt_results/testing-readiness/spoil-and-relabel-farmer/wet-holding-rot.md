# Wet holding and rot

Wet-holding clocks age lots on Night ticks and crossing the limit is recorded; lots without a stamped limit do not use this helper.

- **S** `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` (`:405`) increments `wetHoldingHours` by the phase window's elapsed hours for lots with quantity > 0 **and** both `wetHoldingHours` and `wetHoldingLimitHours` defined, and returns `limitsReached` for crossings. It is called from `src/farmbench/engine/market-system.ts:302` on each phase tick with `phaseWindow(clock.phase)` hours, and emits `NOTICE-WET-LIMIT-*` (`:306–315`).
- **R** a lot with `wetHoldingHours:0, wetHoldingLimitHours:8, moisturePct:24` advanced by 24 hours became `wetHoldingHours:24` with `limitsReached:[{lotId:'L-1',limitHours:8}]`; an identical lot without `wetHoldingLimitHours` was returned unchanged. Finding SR-1 (Medium): wet grain that never receives a limit stamp cannot rot through *this* clock.
- **S** compensation exists: `market-system.ts:378–425` applies `grainNightShrinkLoss` to any lot with moisture or a storage record, with `stagedOutdoor` true when unstored, so unstored wet grain still loses quantity; the missing stamp affects the explicit holding clock, not all decay.
- **S** `lat.md/crop-operations.md#Hauling and storage` documents wet holding and spoilage; no rule was relaxed here.

Verdict: the clock is real and the limit crossing is observable; the stamp requirement is the residual gap.
