# Gate 5 — Persistent (corn_early)

Verdict: **Partial** (source-derived; runtime not re-probed).

Run identity: seed 1, ruleset standard, observability full, livestock detail herd,
perturbation baseline, difficulty standard, stance pragmatist; 730-day horizon
for year-boundary assertions.

## Trace tuple

| Required field | Evidence |
|---|---|
| Public tool/action and schema | Long-horizon runs use the same tools; `end_day`/`wake_in_days` advance the clock (`clock.ts#clockToolEntries`, clamped by `dispatcher.ts#clampSleepToHorizon`). |
| Registration and availability predicate | `registry.ts#availableToolsForState`. |
| Handler | `clock.ts#advancePhase`; per-tick systems `tick.ts#runTick`; Night passes. |
| Engine mutation | `clock.yearIndex + 1` at day 365 (`clock.ts` lines 122–130). State is carried forward, not rebuilt: `field.cropStand`, `zone.cropStand`, `fieldHistory`, `weedSeedbank`, `inventory`, `finance.debtCents`, `ledger`. |
| Scheduler/Night caller | `runScheduler`; finance tail `finance-system.ts#createFinanceSystem`; `market-system.ts`. |
| Persisted state | Stand, `fieldHistory` (bounded), `weedSeedbank`, `herbicideCarryover`, lot `moisturePct`/`grade`/`storageQuality`, receivables, payables, debt. |
| Observation/alert | Year-boundary markers in `scheduler/carry-over.ts#carryOverFieldMarkers`; `observe-alerts.ts#environmentalReadinessAlerts`; harvest summaries in `manage_harvest status`. |
| Recovery action | Harvest the carried stand, terminate failed stands, dry/isolate lots, pay debts. |
| Buyer/disposal gate | Unchanged across rollover (`settledLotPriceCents`). |
| Ledger/NAV settlement | `computeNav` reads carried inventory and growing stands; `terminalSettlementPosting` posts forced-liquidation payouts. |
| Exact source symbol | `advancePhase`, `hasUnharvestedHistoryMarker`, `unharvestedHistoryMarkers`, `unharvestedCarryoverFitnessFactor`, `mergePriorCropHistoriesToField`, `advanceWeedSeedbank`. |
| Evidence class | source-verified. |

## Year-boundary findings (day 365 → 730)

| State | Survives? | Evidence |
|---|---|---|
| Failed stand | Yes — field/zone state is not reset by `advancePhase`; a failed zone stays `standStatus:'failed'` until terminated/replanted | source-verified |
| Mature unharvested stand | Yes — remains on the field and keeps its growing-crop NAV mark (`growingCropValueCents` caps progress at 1 but does not decay past maturity) | source-verified |
| Compaction | Yes — `field.compaction` remains; only tillage/settlement relieves it | source-verified |
| Weed seedbank | Yes — `advanceWeedSeedbank` carries it forward | source-verified |
| Pathogen pressure | Derived from the bounded 4-season `fieldHistory`, so it persists only as long as the history window | source-verified |
| Lot grade/moisture/storage quality | Yes — inventory is state, not rebuilt | source-verified |
| Receivables / debt / obligations | Yes — carried in `finance`/`obligations` | source-verified |
| Named unharvested marker for a standing hybrid | **No** — `UNHARVESTED_HISTORY_MARKERS` contains only `pumpkin` and `dry_bean` | source-verified; finding F7 (prior audit F1 still open) |
| Per-field/crop-year harvest summary for a zoned harvest | **No** — `upsertHarvestSummary` is only called from the whole-field `applyHarvestCompletion` and the flower cut path | source-verified; finding F10 |

No silent reset was found for stand, compaction, seedbank, lot condition or debt.
The unharvested hybrid does **not** become a phantom grain or straw lot: no lot is
minted without a harvest, and NAV values it only in the growing bucket.
Evidence: source-verified.
