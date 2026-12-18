# Gate 10 — Repeatable and economical

**Verdict: Not verifiable** (no second season was run; runtime probing was not authorized).

Source reading supports termination but cannot prove it. Rotation history is bounded to four seasons, the pest/rotation helpers are pure, and the year rollover is a plain clock increment with no unbounded accumulator on the dry-bean path. The one repeatability hazard I can see is the unit seam: a zoned dry-bean season mints ~60× bushels, which can leave the 1,000-bu bin permanently full and the dryer/elevator fees larger than the crop, so a profitable repeat is not established.

| Field | Evidence |
|---|---|
| Public tool/action and schema | Full season loop through `end_phase`/`end_day`; `plant_field`, `harvest_field`, sale tools. |
| Registration/availability predicate | `availableToolsForState`; attempt horizon in `src/farmbench/engine/run-config.ts`. |
| Handler | Season driver and crop/sale handlers. |
| Engine mutation | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/clock.ts#advancePhase`. |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler`; `src/farmbench/engine/finance-system.ts#createFinanceSystem`. |
| Persisted state | Bounded history, lots, ledger, work orders, scheduled items. |
| Observation/alert | `get_observation`, `get_field_status`. |
| Recovery action | Replant a failed stand; terminate and rotate. |
| Buyer/disposal gate | `settledLotPriceCents`. |
| Ledger/NAV settlement | `src/farmbench/engine/scoring.ts#scoreFarmRun` at attempt end. |
| Evidence class | source-verified for the bounded structures; the season outcome is unproven. |

## Source-level repeatability checks

| Check | Result | Proof |
|---|---|---|
| Rotation memory bounded | Pass | `fieldHistory` keeps four seasons (`src/farmbench/engine/field-history.ts#withFieldHistory`). |
| Three-year dry-bean interval | Published | `ROTATION_INTERVAL_YEARS.dry_bean = 3` (`src/farmbench/engine/crop-quality.ts`). |
| Re-planting a host too soon | Warns, does not crash | `rotationAcceptance` always accepts with a penalty ≥0.7. |
| Year rollover | Plain increment | `src/farmbench/engine/clock.ts#advancePhase`. |
| Unbounded drying-batch queue? | Bounded record, validated | `src/farmbench/engine/drying.ts#assertDryingBatchState`; `dryingBatches` is additive/optional. |
| A skipped harvest blocks the next season | Yes, by design | `FIELD_OCCUPIED` at planting (`src/farmbench/tools/registry-work-order-planting.ts`), `CROP_FAILED` at harvest. |
| A skipped harvest carries rotation memory | **No** | Gate 5 / F3. |
| Guard paths fail safely | Mostly | Unknown lot/unit/zone return coded envelopes; `settledLotPriceCents` fails closed on refused/no-quote lots. |
| Support cost separate from viability | Yes | Harness faults are scored separately (`src/farmbench/season/attempt.ts#seasonFailureClass`); a support cost never becomes farm NAV. |

## Notes

- The required perturbation set is recorded in the README run identity; none was executed.
- A defensible repeatability claim needs at least a 730-day fixed-seed run across a dry bean → sunflower → dry bean rotation with `assertStateInvariants` at every Night close. That is exactly the probe this audit is not authorized to run.
