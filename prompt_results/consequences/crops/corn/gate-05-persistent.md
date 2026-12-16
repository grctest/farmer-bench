# Gate 5 — Persistent (corn)

Verdict: **Partial (source-derived; not re-probed).**

What survives:
- The `cropStand` itself survives the Day-365 rollover: the clock only changes `yearIndex/day` (`src/farmbench/engine/clock.ts#advancePhase`), and no rollover code clears `cropStand` (no `cropStand: undefined` assignment exists in `src/farmbench/engine`). Replanting is refused while a stand exists unless it is failed (`src/farmbench/tools/registry-work-order-planting.ts:793`), and termination of a mature non-cover stand is refused with `NOT_A_COVER` (`src/farmbench/tools/registry-work-orders.ts#createTerminateWorkOrder`).
- Compaction, `weedSeedbank`, pathogen pressure and lot moisture/grade persist in field/inventory state; lots age through `advanceStoredCropQuality`.
- Debts/receivables persist in `finance`, `ledger` and `programsState`.

What does **not** survive as the prompt requires:
- `UNHARVESTED_HISTORY_MARKERS` (`src/farmbench/engine/field-history.ts:689`) contains only `pumpkin` and `dry_bean`. For corn, an unharvested planting row writes no named marker, so `unharvestedHistoryMarkers`/`unharvestedCarryoverFitnessFactor` (`field-history.ts:745`) return neutral for a corn successor. The horizon-marker expectation (N2) is therefore unmet for corn even though the stand itself persists.

Evidence: source-verified.
