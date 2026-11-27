# Stage 6 — Bunch grading and cooling (flower farmer)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `build_postharvest_line` and `process_harvest_lot`; graded-lot minting, stem-to-bunch conversion, grade table, daily capacity, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, cooler capacity/energy, and one-time spoilage. Absence of a dedicated flower cooler or bunch-grade table recorded.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:63` (`build_postharvest_line`, `process_harvest_lot`) | source-verified | Registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:881` | source-verified | `line_id`/`lot_id` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | `UNKNOWN_ID` on bad line/lot. |
| Handler | `src/farmbench/engine/postharvest.ts#buildPostharvestLine:293`, `#processHarvestLot:370` | source-verified | Capital line; lot processing. |
| Engine mutation | `src/farmbench/engine/postharvest.ts:390-521` (`lotQuantityKg`, trim, labour/energy, `*-GRADED` mint, one-time spoilage stamp) | source-verified | Correct native-unit→kg conversion and rolling day-key pruning present. |
| Scheduler / Night caller | `src/farmbench/engine/postharvest.ts#advancePostharvestNight:532`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | Night ages graded lots once past life. |
| Persisted state / invariants | `src/farmbench/engine/postharvest.ts#POSTHARVEST_MAX_RETAINED_DAY_KEYS:128`, `#pruneProcessedDays:235`; `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots:1910` | source-verified | Earlier unbounded-day defect is closed in current source. |
| Observation | `src/farmbench/engine/observe-alerts.ts#postharvestAlerts:1448`; `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | Line/lot views published. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/postharvest.ts:317-333,480-489` | source-verified | Capital and labour/utilities post real cash; line is a NAV structure. |
| Shelf life / grade | `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS:136` (=7), `#POSTHARVEST_LINES:29` (grades `A`) | source-verified | No flower grade band; no stem/bunch conversion. |

## Positive path

The generic postharvest loop is real and currently sound: `buildPostharvestLine:293` posts capital and appends a NAV-bearing structure, `processHarvestLot:370` converts the raw lot to kg via `lotQuantityKg:166`, enforces daily capacity, charges labour/utilities, trims loss, and mints a collision-checked positive-quantity `*-GRADED` lot (`postharvest.ts:390-465`). `advancePostharvestNight:532` applies a one-time write-down past the seven-day shelf life, and `pruneProcessedDays:235` keeps day keys within the invariant cap — the two defects reported by older audits are not present in current source (**historical**, independently re-derived as closed).

## Negative / guard path

The flower-specific requirements are absent. `POSTHARVEST_LINES` offers wash/pack, `hydro_cooler` (`postharvest.ts:41`), `forced_air_cooler` (`:52`) and grader/sizer — generic produce lines, no flower cooler asset — and every profile stamps grade `A` (`:39,50,61`), so there is no stem/bunch grade table. `kgToLotUnit:197` converts kg back to `bu`/`lb`/`cwt`/`t`, never to a stem or bunch unit; there is no stem-to-bunch conversion factor. Because Stage 4 cannot mint a raw flower lot, `processHarvestLot` has no flower lot to consume; a caller-supplied `productId` cannot create one because `settledLotPriceCents` and the lot id authority read persisted state, not labels. The "graded flower bunch" is therefore evidence of absence, not a live loop.

## Findings

- **FF-02 (Critical):** no stem/bunch unit or conversion in `src/farmbench/engine/postharvest.ts#kgToLotUnit:197` — add a stem→bunch factor and unit branch.
- **FF-05 (Critical):** no dedicated flower cooler/grade table in `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES:29` — add a `flower_cooler` profile and grade bands.
