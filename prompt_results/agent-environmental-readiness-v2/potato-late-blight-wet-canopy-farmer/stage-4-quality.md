# Stage 4 — Quality

Does `potatoBlightQuality` and the timing adjustment reach harvest grade and
cure outcome?

## Evidence matrix

| Link | Wired? | Source | Evidence class |
| --- | --- | --- | --- |
| `potatoBlightQuality` applied to stand quality | Yes | `src/farmbench/engine/agronomy.ts:1675-1677` | source-verified |
| `potatoCureOutcome` reads pressure at harvest | Yes | `src/farmbench/engine/crop-quality.ts:913-928` | source-verified |
| Timing adjustment sets disease grade/value | Yes | `crop-completion-harvest.ts:993-1003` | source-verified |
| Grade feeds market value | Yes | `crop-quality.ts:23` GRADE_DISCOUNTS, `harvest.ts` grade path | source-verified |
| Cellar/storage loss follows storability | Yes | `crop-quality.ts:1217-1473` `advanceStoredCropQuality` | source-verified |

## Per-stage trace

- **Tool/schema:** harvest work order; storage pass at Night.
- **Registration/availability:** harvest and storage are core operations.
- **Handler:** `harvestQualityOverlay` (`crop-quality.ts:809`),
  `potatoCureOutcome` (`:136`), `potatoBlightTimingAdjustment` (`:1996`).
- **Engine mutation:** stand quality reduced in agronomy; lot grade and
  `storageQuality` stamped at harvest; nightly shrink in
  `advanceStoredCropQuality`.
- **Scheduler/Night caller:** agronomy tick and market-system Night shrink.
- **Persisted state/invariants:** `storageQuality.storability`,
  `storageLossPct`, `cellarRotPct` bounded.
- **Observation/alert:** `potatoFieldCureForecast` (`crop-quality.ts:218`)
  exposes a forward grade.
- **Ledger/NAV:** lot `valueCents` reflects grade discount.
- **Source symbol:** `potatoCureOutcome`
  (`src/farmbench/engine/crop-quality.ts:136`).
- **Evidence class:** source-verified.

## Assessment

This stage is fully functional. Pressure reaches quality in the stand, then
grade, cure, storage loss and lot value. `potatoBlightQuality` is not dead
(it is called at `agronomy.ts:1677`), and the timing adjustment reuses the same
cure ladder rather than a second scheme.
