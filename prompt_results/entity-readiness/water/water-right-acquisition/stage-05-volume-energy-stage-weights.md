# Stage 05 — Volume, energy and stage weights

**Gate bottom line:** PASS with economic caveat.

Read the whole loop as: one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — `irrigate_field` accepts `mm`/`depthMm`/`depth_mm`, `growthStage` and `uniformityPct` (`tools/input-schema-fallbacks.json` irrigate_field keys; max 100 mm per tool description).
- **Reachable** — Acres and depth are validated by `checkIrrigationFeasibility` (`water-rights.ts:363-372`); work-order gates share the same limits.
- **Executed** — `applyIrrigateCompletion` computes `appliedMm = min(requested, remainingRightMm, remainingCapacityMm)` and emits `IRRIGATION_CAPACITY_CLAMPED` when clamped (`water-rights.ts:1131-1158`).
- **Effective** — `irrigationVolumeLitres` uses `LITRES_PER_ACRE_MM = 4,046.8564224` (`:60,492-500`); energy divides by efficiency (`:503-515`); cost is rounded whole cents with a safe-integer guard (`:518-534`); stage weight multiplies delivered water (`:1175-1214`).
- **Observable** — Window advice exposes weight/inPeakWindow/peakStages (`water-rights.ts:581-594`); the event records volumeMl, energyKwh, costCents and `wastedWaterMm` (`:1248-1257`).
- **Settled** — One `utilities`/`cash` posting for costCents plus one cash decrement (`:1359-1375`); wasted water is recorded but still charged to right and meter.
- **Repeatable** — PumpedTodayLitres prevents same-day double pumping beyond capacity (`:306-320,466-467`); no dispatcher season was run.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Constant and volume formula match the prompt | `water-rights.ts#LITRES_PER_ACRE_MM:60 / #irrigationVolumeLitres:492` | source-verified | PASS |
| Stage weights include corn flowering 1.5 and planted 0.7 | `water-rights.ts#IRRIGATION_STAGE_WEIGHTS:537-567` | source-verified | PASS |
| Tariff is state-derived with legacy fallback | `water-rights.ts:1230-1242` | source-verified | PASS (prior divergence fixed) |
| Capacity clamp is disclosed | `water-rights.ts:1135-1158` | source-verified | PASS (prior silent clamp fixed) |
| Over-application is charged and recorded | `water-rights.ts:1220,1256,1323-1339` | source-verified | PASS with economic caveat |

## Findings raised in this stage

- **WF-01 (High)** — A caller can understate acres and buy a full-field right at a discounted price See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-08 (Verdict-level)** — Economic viability is not verifiable without an authorized fixed-seed dispatcher probe See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
