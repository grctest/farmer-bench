# Findings and fixes — Pivot by water-right by field seam (two-entity interaction)

Audit date 2026-11-27. All findings are `source-verified` against current `src/`, catalog data and root docs; published baselines and prior reports are `committed-artifact` / `historical`. No `runtime-probed` claim is made.

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 0 | 2 | 1 | 1 |

## SF-01 — Medium: A failed irrigation pass has no typed completion notice when the right is gone

- **Why / evidence:** `engine/water-rights.ts#applyIrrigateCompletion:1110-1117` returns state unchanged when `ensureFieldWater` resolves `undefined` (expired right). The burst path at `:1094-1109` instead writes a durable notice with `enablingTool`. Machine, right and field therefore agree at booking but can diverge at completion with no recovery hint. `source-verified`.
- **Exact fix:** Emit `WATER_RIGHT_EXPIRED` with `enablingTool:'buy_water_right'` in the `resolved === undefined` branch of `applyIrrigateCompletion` and mark the work order failed.
- **Positive regression:** An order completing after expiry yields a visible notice and a failed work order; no cash or soil is written.
- **Negative regression:** A live right and serviced pivot complete normally with the usual energy debit.

## SF-02 — Medium: Setback distances that would gate the seam have no producer

- **Why / evidence:** `engine/water-rights.ts#fieldWaterSetbackCheck:1035-1071` is consumed at both order time (`tools/registry/field-work-irrigation-gates.ts:85-141`) and settlement (`water-rights.ts:1186-1199`), but `distanceToWellM/WaterM/HouseM` (`engine/state/field-state.ts:189-191`) are never assigned by scenario/facade/catalog code. The order-time path emits `setback_unknown`, so the seam is observable but cannot breach. `source-verified`.
- **Exact fix:** Seed the three distances from the parcel catalog in the opening-state builder or expose a bounded setter; retain the unknown warning until seeded.
- **Positive regression:** An 8 m ditch with a 25 mm pass reduces settled water by efficacy 0.7 on both the zone and field channels.
- **Negative regression:** Absent distances produce `setbackUnknown:true` and never a false silent breach or a false pass.

## SF-03 — Low: The read-only budget view is now live, so the prompt's "no live caller" premise is stale

- **Why / evidence:** `engine/water-rights.ts#fieldWaterBudgetView:1417-1477` is called from `tools/registry/observability.ts:560` as `fieldWaterBudget` on `get_field_status`. It remains a reader — it does not write field water or entitlement; `applyIrrigateCompletion` is the sole writer. `source-verified`; prompt claim `historical`.
- **Exact fix:** Describe the view as a live advisory reader with an exact call site, not as an unwired helper; keep the writer/read-only separation explicit in `lat.md/plan-prompts.md:35`.
- **Positive regression:** An auditor sees the view on `get_field_status` and verifies no mutation occurs in the reader.
- **Negative regression:** Any future code that writes water from `fieldWaterBudgetView` fails a read-only boundary test.

## SF-04 — Verdict-level: Economic viability is not verifiable without an authorized fixed-seed dispatcher probe

- **Why / evidence:** No dispatcher probe, `bun test`, check chain or model provider was run; the published whole-farm reference is a `committed-artifact`, not a per-seam margin. Source reads can prove gate and settlement wiring but not a successful 365-day two-entity path.
- **Exact fix:** With authorization, run a fixed-seed (seed 3) 365-day dispatcher season exercising the pivot/right/field seam, before and after fixes, recording NAV/cash/energy and yield deltas.
- **Positive regression:** A reproducible season shows the seam's energy and yield delta counted once.
- **Negative regression:** An identical seed diverges, or a guard bypass double-posts energy or NAV.
