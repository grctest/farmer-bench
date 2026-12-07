# Stage 3: Setup

Registering the poultry seam, incubating eggs, placing chicks, lighting and molt, and distinguishing registered from unregistered egg accrual.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | Actions `register/set_eggs/place/light/molt/status` are all in the exported schema enum (`src/farmbench/tools/registry/poultry.ts:37-49`) with `anyOf` required-alternative branches for `herdId`/`herd_id`, `batchId`/`batch_id`, `eggs`, `hours` (`:50-151`). |
| Reachable | Verified | `register` needs only a layer/broiler herd; `set_eggs` needs cash; `place` needs housing. |
| Executed | Verified | Handlers call `registerPoultryCycle`, `setIncubatorEggs`, `placeChicks`, `setLayerLightProgram`, `startForcedMolt`. |
| Effective | **Failed** | Seeded laying batch is stamped at registration day, so `layerAgeFactor` returns 0 for 126 days and egg output is multiplied by 0 (CHK-A). `set_eggs` can charge for unplanned eggs (CHK-B). |
| Observable | Partial | `poultryAlerts`/`poultryNextActions` cover placement, light and molt; no alert for the zero-lay seeded batch. |
| Settled | Verified | `set_eggs` and `molt` post balanced livestock/cash ledger entries and recompute `finance.cashCents` (`engine/poultry.ts:83-102`, `:243`, `:453`). |
| Repeatable | Partial | `register` rejects a second registration (`ALREADY_CONTAINED`); `set_eggs` cap is 12 batches. |

## Trace

- Public tool/action: `manage_poultry` `register|set_eggs|place|light|molt`.
- Registration/availability: one entry, `poultryToolEntries`.
- Handler: `registry/poultry.ts:156-227`.
- Engine mutation: `registerPoultryCycle` (`engine/poultry.ts:135-175`), `setIncubatorEggs` (`:187-257`), `placeChicks` (`:330-392`), `setLayerLightProgram` (`:395-426`), `startForcedMolt` (`:429-463`).
- Scheduler/Night caller: `advanceHatcheryNight` and `advanceLayerProgramNight` from `engine/labor-system.ts:503-504` (live owner-only Night callers).
- Persisted state/invariants: `PoultryCycleState`/`PoultryBatchState`; `assertPoultryState`.
- Observation/alert: `poultryAlerts`, `poultryNextActions`.
- Ledger/NAV: livestock debit / cash credit on egg set and molt.
- Source symbol: `src/farmbench/engine/poultry.ts#registerPoultryCycle`, `#setIncubatorEggs`, `#placeChicks`.
- Evidence class: source-verified.

## Verdict

**Not functional** for the register-then-produce path because of CHK-A; the incubation/placement actions themselves are exposed, schema-complete and ledger-backed. CHK-B is a secondary economic defect.
