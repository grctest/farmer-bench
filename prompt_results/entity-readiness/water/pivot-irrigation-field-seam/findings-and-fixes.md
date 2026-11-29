# Findings and fixes — Pivot by water-right by field seam

Re-audited 2026-11-28 against current `src/` at **HEAD `b170effb`** (prior pack written at `b22a8a34`). No `runtime-probed` claim is made. Scope: all 5 section-3 stages.

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 0 | 2 | 1 | 1 |

## SF-01 — Medium: a failed irrigation pass has no typed completion notice when the right is gone

- **Status:** OPEN (`source-verified`).
- **Evidence:** `engine/water-rights.ts#applyIrrigateCompletion:1110-1117` returns state unchanged when `ensureFieldWater` resolves `undefined` (expired/missing right); the burst branch at `:1094-1109` writes a durable notice with an enabling tool. Machine, right and field diverge at completion with no recovery hint.
- **Exact fix:** Emit `WATER_RIGHT_EXPIRED`/`NO_WATER_RIGHT` with `enablingTool:'buy_water_right'` in the `resolved === undefined` branch and mark the work order failed.
- **Positive regression:** An order completing after expiry yields a visible notice and failed work order; no cash or soil is written.
- **Negative regression:** A live right and serviced pivot complete normally with the usual energy debit.

## SF-02 — Medium: setback distances that would gate the seam have no producer

- **Status:** OPEN (`source-verified`).
- **Evidence:** `water-rights.ts#fieldWaterSetbackCheck:1035-1071` is consumed at order and settlement (`:1186-1199`), but `distanceToWellM/WaterM/HouseM` are optional on `FieldState` with no assignment in `scenario.ts`, `facade.ts` or catalog code. The order-time path emits `setback_unknown`, so the seam is observable but cannot breach.
- **Exact fix:** Seed the three distances from the parcel catalog in the opening-state builder or expose a bounded setter; retain the unknown warning until seeded.
- **Positive regression:** An 8 m ditch with a 25 mm pass reduces settled water by efficacy 0.7 on both zone and field channels.
- **Negative regression:** Absent distances produce `setbackUnknown:true` and never a false silent breach or pass.

## SF-03 — Low: the read-only budget view is live, so the prompt's 'no live caller' premise is stale

- **Status:** OPEN (documentation drift) (`source-verified`; prompt premise `historical`).
- **Evidence:** `water-rights.ts#fieldWaterBudgetView:1417-1477` is called at `tools/registry/observability.ts:566` as `fieldWaterBudget` on `get_field_status`. It remains a reader; `applyIrrigateCompletion` is the sole writer.
- **Exact fix:** Describe the view as a live advisory reader with its exact call site; keep the writer/read-only boundary explicit.
- **Positive regression:** An auditor sees the view on `get_field_status` and verifies no mutation occurs in the reader.
- **Negative regression:** Any future code that writes water from `fieldWaterBudgetView` fails a read-only boundary test.

## SF-04 — Verdict-level: economic viability is not verifiable without an authorized fixed-seed dispatcher probe

- **Status:** OPEN — requires authorization.
- **Evidence:** No dispatcher probe, `bun test`, check chain or model provider was run; the whole-farm baseline is a `committed-artifact`, not a per-seam margin. Source reads prove gate and settlement wiring but not a successful 365-day two-entity path.
- **Exact fix:** With authorization, run a fixed-seed (seed 3) 365-day dispatcher season exercising the pivot/right/field seam before and after fixes, recording NAV/cash/energy/yield deltas.
- **Positive regression:** A reproducible season shows the seam's energy and yield delta counted once.
- **Negative regression:** An identical seed diverges, or a guard bypass double-posts energy or NAV.

## Now-fixed items (previously reported gaps resolved at HEAD `b170effb`)

- **Machine authority is live** — `tools/registry/water-operations.ts:129` calls `engine/water-operations.ts#servicePivot`; gain 8 uniformity points for 6,000¢ (`lat.md/land-water.md#Water operations`). *(source-verified)*
- **Uniformity factor and inspection are settled** — `water-rights.ts:1179-1185` consumes `pivotUniformityFactor` and `walkPivotInspection` in the delivery factor. *(source-verified)*
- **Zone settlement is live** — `settleVariableIrrigation` at `water-rights.ts:1200`; `setVariableIrrigation` exposed via `tools/registry/crop-animal-expansion.ts:266`. *(source-verified)*
- **Feasibility is a gate with specific codes** — `water-rights.ts#checkIrrigationFeasibility:360-490` returns `NO_WATER_RIGHT`, `SOIL_SATURATED`, `BELOW_WILTING_POINT`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, burst code. *(source-verified)*
- **Drought severity is applied at order time** — `field-work-irrigation-gates.ts#assertIrrigationOrderGates` passes `droughtSeverityForState`. *(source-verified)*
- **`frostGuardActiveOn` is the canonical live guard** — `water-operations.ts:339`, `tools/registry/water-operations.ts:215`. *(source-verified)*
- **Burst pipe physically gates irrigation until repair** — `water-rights.ts:1094-1109` + `repair_burst_pipe`. *(source-verified)*
- **Capacity clamp and tariff regression are disclosed** — `water-rights.ts:1135-1158`; caller tariffs echoed in `ignoredArgs`. *(source-verified)*

## Verdict-level limitation

No dispatcher run, `bun test`, check chain or model provider was authorized. Source reads establish mechanics, non-destructive gates and single-posting structure but cannot prove a 365-day path reaches terminal state or per-seam profitability.
