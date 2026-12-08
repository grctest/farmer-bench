# Stage 8 — Harvest timing: right, too early, too late

**Stage question:** Is the Oct 1–20 window enforced, is frost before window end priced, is field harvest moisture estimated and consumed, and is the produce grade kept out of grain-moisture pricing? Is a drydown forecast visible before the agent books hand labour?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | `harvest_field`, `get_field_status`, `get_storage_status` |
| Reachable | PASS | source-verified | harvest order within window |
| Executed | PASS (source) | source-verified | harvest completion computes moisture, frost injury and grade |
| Effective | PASS | source-verified | moisture/immaturity/frost move value and quantity |
| Observable & recoverable | PARTIAL | source-verified | window and frost risk published; drydown projection absent from field status |
| Settled & durable | PASS | source-verified | moisture and grade persist on the lot |
| Repeatable & economical | PARTIAL | source-verified | no run executed |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Harvest window Oct 1–20 | `src/farmbench/catalog/data/crops/pumpkin.json` (`harvest.window`) | source-verified | PASS |
| Out-of-window order is refused with enabling tool | `tests/unit/entity-readiness/crops-dry-bean.test.ts` pattern; `tools/registry-work-order-harvest.ts` window gate | source-verified | PASS |
| Field harvest moisture is estimated from the profile | `src/farmbench/engine/harvest-moisture.ts:30` (`estimateFieldHarvestMoisturePct`), caller `harvest-moisture.ts:300` | source-verified | PASS |
| Moisture-coupled harvest loss is consumed | `src/farmbench/engine/crop-completion-harvest.ts:579` | source-verified | PASS |
| Frost injury folded into quantity/value | `src/farmbench/engine/crop-completion-harvest.ts:678-686`, `:1404` | source-verified | PASS |
| Immature high-water lot grades `immature` | `src/farmbench/engine/crop-quality.ts:1080-1105` | source-verified | PASS |
| Produce moisture is not treated as grain moisture at spot | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:568-570` (`isProduceLot` → zero mycotoxin risk) | source-verified | PASS |
| Drydown forecast in field status | `src/farmbench/engine/observability.ts:840-870` (frost only); `observe-views.ts:816-855` (moisture preview is for stored lots) | source-verified | **GAP** |
| `drydownMoisture` has a live caller | `src/farmbench/engine/harvest.ts:250`, `:1036` (`moistureSettlementPreview`) | source-verified | PARTIAL (stored-lot preview only) |

## Trace

`harvest_field` → harvest work-order handler → window/catalog check → `applyCropWorkOrderCompletion` → `estimateFieldHarvestMoisturePct` + `moistureCoupledHarvestLossPct` → `harvestQualityOverlay` (produce branch: immaturity, frost ceiling, holding clock) → `harvestToInventory` (integer pounds, grade, moisture) → observation (`frostRisk`, `predictedMaturityDay`) → no immediate ledger sale; inventory value → produce holding at Night → sale settlement.

## Source-verified specifics

- Pumpkin is a `produce` handling class: `elevator_drying_gate_pct` and `elevator_severe_moisture_pct` are `null`, so grain moisture shrink/drying never applies.
- `pumpkinFrostInjuryPct` converts freezing nights below −1 °C into a bounded injury share and `pumpkinFrostGradeCeiling` caps the grade (`crop-quality.ts:2117-2140`).
- The produce holding profile is stamped at harvest with the catalog midpoint temperature/RH (`crop-quality.ts:1100-1106`).

## Gaps

- `get_field_status` publishes frost risk but no projected harvest moisture. The agent must book hand labour (which has a crew/cash gate) without a moisture/drydown forecast; only a stored lot exposes `projectedMoisturePct` (`observe-views.ts:854`). (Medium, PK-04.)
  - **Enhancement pass correction:** a `predictedHarvestMoisture` row is now published in `get_field_status` (`observability.ts:1151-1160`), but for produce it is the static catalog fruit-water band from `w3-read-tools.ts:147-164` (basis "no field drydown"), not a weather-driven forecast. The gap is narrowed, not gone.
