# Stage 7 — Nightly decay and shelf life (`flower_grading_line`)

Verdict: **partially functional** — crop-level decay is live; line-level cool/pack preservation is absent. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Decay function | `advanceFlowerQuality` decays vase life, turgor and damage from temperature/RH, monotonically downgrading grade | `engine/flower-quality.ts:134–179` |
| Live caller | Harvest-quality night path calls it with persisted holding state | `engine/crop-quality.ts:1040` |
| Finished-good spoilage | `advanceProcessingNight` applies 0.6 haircut past `batch.shelfLifeDays` (bouquet 10 days) | `value-added-processing.ts:824–895` |
| Live caller | `engine/labor-system.ts:691` | source-verified |
| Price coupling | `settledLotPriceCents` uses the persisted grade and booked value; crop-level grade decay reaches this quote for graded lots | `market-sale-paths.ts:205–290` |
| Line gap | No `flower_grading_line` batch holds temperature/RH, so a warm vs cool line pass is indistinguishable | source-verified |

## Complete trace

- **Tool/action**: none; Night-owned.
- **Registration/availability**: Night systems assembled by `engine/facade.ts#endPhase`; callers above are live.
- **Execution**: after the dated window, lot value falls by 60% once; flower quality downgrades at night from state.
- **Scheduler/Night**: both callers on every Night tick.
- **Persisted state/invariants**: `batches[].spoiled`, lot `valueCents`, `FlowerQualityState.remainingVaseLifeDays`.
- **Observation/alert**: `get_value_added_status` reports `vaseLifeDaysRemaining`; value-added spoilage alert at `engine/observe-alerts.ts:1423`.
- **Ledger/NAV**: cash-neutral write-down posted once.
- **Exact fix**: when adding the line, persist holding conditions on its batch and call `flower-quality.ts#advanceFlowerQuality` from the line's Night pass; feed the resulting grade to `settledLotPriceCents`.
- **Positive regression**: a cool packed lot holds `florist_a` through several nights, a warm lot slides to `florist_b`/`cull`, and price follows.
- **Negative regression**: a second night does not double-post a spoilage write-down.
