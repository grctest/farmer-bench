# Findings and fixes — Pivot by water-right by field seam (two-entity interaction)

Re-audited 2026-11-28 against current `src/`, catalog data and root docs. Every gap below was re-derived from source; published baselines and prior reports are `committed-artifact` / `historical`. No `runtime-probed` claim is made.

Scope: all 5 section-3 stages of the assigned seam prompt

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 0 | 2 | 1 | 1 |

## SF-01 — Medium: A failed irrigation pass has no typed completion notice when the right is gone

- **Status:** OPEN — still reproducible in current source.
- **Why / evidence:** `engine/water-rights.ts#applyIrrigateCompletion:1110-1117` returns state unchanged when `ensureFieldWater` resolves `undefined` (expired/missing right). The burst path at `:1094-1109` instead writes a durable notice with `enablingTool`. Machine, right and field can therefore diverge at completion with no recovery hint. Re-verified 2026-11-28. `source-verified`.
- **Exact fix:** Emit `WATER_RIGHT_EXPIRED` with `enablingTool:'buy_water_right'` in the `resolved === undefined` branch and mark the work order failed.
- **Positive regression:** An order completing after expiry yields a visible notice and failed work order; no cash or soil is written.
- **Negative regression:** A live right and serviced pivot complete normally with the usual energy debit.

## SF-02 — Medium: Setback distances that would gate the seam have no producer

- **Status:** OPEN — still reproducible in current source.
- **Why / evidence:** `engine/water-rights.ts#fieldWaterSetbackCheck:1035-1071` is consumed at booking and settlement, but `distanceToWellM/WaterM/HouseM` (`field-state.ts:189-191`) are never assigned by scenario/facade/catalog code. The order-time path emits `setback_unknown`, so the seam is observable but cannot breach. `source-verified`.
- **Exact fix:** Seed the three distances from the parcel catalog in the opening-state builder or expose a bounded setter; retain the unknown warning until seeded.
- **Positive regression:** An 8 m ditch with a 25 mm pass reduces settled water by efficacy 0.7 on both zone and field channels.
- **Negative regression:** Absent distances produce `setbackUnknown:true` and never a false silent breach or pass.

## SF-03 — Low: The read-only budget view is now live, so the prompt's 'no live caller' premise is stale

- **Status:** OPEN (documentation drift) — source premise refuted.
- **Why / evidence:** `engine/water-rights.ts#fieldWaterBudgetView:1417` is called from `tools/registry/observability.ts:566` as `fieldWaterBudget` on `get_field_status`. It remains a reader — `applyIrrigateCompletion` is the sole writer. `source-verified`; prompt claim `historical`.
- **Exact fix:** Describe the view as a live advisory reader with its exact call site, not an unwired helper; keep the writer/read-only separation explicit.
- **Positive regression:** An auditor sees the view on `get_field_status` and verifies no mutation occurs in the reader.
- **Negative regression:** Any future code that writes water from `fieldWaterBudgetView` fails a read-only boundary test.

## SF-04 — Verdict-level: Economic viability is not verifiable without an authorized fixed-seed dispatcher probe

- **Status:** OPEN — requires authorization.
- **Why / evidence:** No dispatcher probe, `bun test`, check chain or model provider was run; the whole-farm reference is a `committed-artifact`, not a per-seam margin. Source reads prove gate and settlement wiring but not a successful 365-day two-entity path.
- **Exact fix:** With authorization, run a fixed-seed (seed 3) 365-day dispatcher season exercising the pivot/right/field seam, before and after fixes, recording NAV/cash/energy and yield deltas.
- **Positive regression:** A reproducible season shows the seam's energy and yield delta counted once.
- **Negative regression:** An identical seed diverges, or a guard bypass double-posts energy or NAV.

## Now-fixed items (previously reported gaps resolved in current source)

These are **not** open findings; each was re-verified against current source and is listed with its live implementation so a stale report cannot re-raise it.

- **Drought severity is applied at irrigation order time** — `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` passes `droughtSeverityForState`; confirmed live. *(source-verified)*
- **`frostGuardActiveOn` is the canonical live guard predicate** — `engine/water-operations.ts:339` and `tools/registry/water-operations.ts:215` call it; the documented 'no production caller' premise is false. *(source-verified)*
- **`fieldWaterBudgetView` is a live read-only status reader** — `tools/registry/observability.ts:566` publishes it as `fieldWaterBudget` on `get_field_status`; it writes no state. *(source-verified)*
- **Burst pipe physically gates irrigation until repair** — `engine/water-rights.ts:1094-1109` blocks the pass with a durable notice; `tools/registry/infrastructure.ts:542` registers `repair_burst_pipe`. *(source-verified)*
- **`applyWinteriseCompletion` is wired at settlement** — Live callers at `engine/crop-completion.ts:2668` and `tools/registry-work-orders.ts:1993`; the 'integration-owned' note is stale. *(source-verified)*
- **Capacity clamp is disclosed, not silent** — `engine/water-rights.ts:1135-1158` posts `IRRIGATION_CAPACITY_CLAMPED` when requested mm exceeds deliverable mm. *(source-verified)*
- **Caller-controlled tariff and capacity regression are guarded** — `tools/registry/water.ts:308-324,378-381` rejects/warns on regression and echoes caller tariffs in `ignoredArgs`. *(source-verified)*
- **Water-right capital is counted in NAV once** — `engine/scoring.ts#waterRightCapitalCents:242,590`. *(source-verified)*

## Verdict-level limitation

No operator authorization was given for a live dispatcher run, `bun test`, the full check chain or a model provider. Source reads can establish mechanics, non-destructive gates and single-posting structure, but cannot prove a 365-day path reaches terminal state or that the entity is profitable. The whole-farm scripted-year baseline in `README.md` / `CHANGELOG.md` is a `committed-artifact`, not a per-entity margin.
