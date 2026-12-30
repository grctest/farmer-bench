# Stage 6 — Postharvest interaction

Gate result: **Pass (source-verified)** — the raw lot's persisted quality and the post-harvest
lines feed the batch; no caller label enters the cost or grade path.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Post-harvest profiles | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` (line 47): `wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer`, `flower_grading` | source-verified |
| Processing window | `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` (`postharvest.ts:185`), `POSTHARVEST_MAX_RETAINED_DAY_KEYS = 3`; `pruneProcessedDays` keeps the rolling window | source-verified |
| Line build | `buildPostharvestLine` (`postharvest.ts:368`): `ALREADY_INSTALLED`, `MAX_POSTHARVEST_LINES = 8`, capital ledger debit `equipment`/credit `cash`, structure row | source-verified |
| Line processing | `processHarvestLot` (`postharvest.ts:508`) charges labour at `POSTHARVEST_LABOUR_CENTS_PER_MINUTE` × minutes × kg, energy, trims loss, upgrades grade via `postharvestProduceGrade`, mints `<lot>-GRADED` with 7-day dated life | source-verified |
| Grade from state | `postharvestProduceGrade` (`postharvest.ts:108`) uses `storageLossPct`, `bruisePct`, `chillingPct`; never a caller grade | source-verified |
| Raw quality reaches the batch | `processValueAddedBatch` reads `source.grade`, `gradeMultiplier(source.grade)` scales the consumed value and downgrades `finishedGrade`; `preProcessingGrade` stamped | source-verified |
| Post-harvest graded lot is processable | output keeps `productId` (e.g. `potato`) and a non-zero quantity; the freezing line accepts it; a second pass is refused (`ALREADY_GRADED`) | source-verified |
| Post-harvest night | `advancePostharvestNight` (`postharvest.ts:759`) applies the 0.6 haircut at `gradedLotExpired`, cash-neutral, single-shot | source-verified |
| `POSTHARVEST_PROCESSING_WINDOW_DAYS` used | capacity/processed-day maps only (not the freezing batch), as designed | source-verified |

## Trace

- **Public tools**: `build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status`
  (registered from the postharvest group; the freezing stage consumes their state seam).
- **Engine mutation**: `processHarvestLot` consumes the raw lot, appends a `*-GRADED` lot
  carrying `gradedAtYearIndex`/`gradedAtDay`/`gradedShelfLifeDays: 7`, and posts
  labour/energy + inventory premium (`other_income` credit).
- **Night caller**: `runNightDomainPasses` → `advancePostharvestNight` (labor-system.ts:566).
- **Persisted state/invariants**: graded lots keep their raw `productId` and unit, so the
  freezing convertor (`rawLotQuantityKg`) accepts `cwt`/`lb`/`kg`/bunch. `assertPostharvestState`
  validates line ids and the retained-day map.
- **Observation**: `postharvestAlerts` + `get_postharvest_status`; the value-added observation
  shows the finished lot's `sourceLotId` lineage.
- **Ledger/NAV**: the premium is capitalised into the graded lot's `valueCents` (it affects
  inventory/NAV), but a finished good sells at the engine register price (see FRZ-02), so the
  packhouse premium is not recovered in the sale price of a frozen lot.

## Notes / adjacent defect

- **FRZ-12 (adjacent)** — `buildPostharvestLine` allocates `POST-<year>-<n>` from live lines
  only and does not persist a line high-water mark, while `decommissionPostharvestLine` keeps
  the NAV structure row. Decommission → rebuild the same line kind in the same crop year
  reuses the id (`POST-0-1`), producing a duplicate structure id and a `TypeError` in
  `assertStructures` on the next tick. This is a post-harvest defect, listed because the
  post-harvest line is the feeder surface for the freezing batch.
- An agent can add a post-harvest line to lift grade/value before freezing, but the frozen
  lot's sale price is driven by the register and the persisted grade, not the packhouse
  premium book value (FRZ-02 makes this worse at `sell_product`).
