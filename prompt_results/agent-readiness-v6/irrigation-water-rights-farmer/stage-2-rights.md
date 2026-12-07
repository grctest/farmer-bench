# Stage 2 — Rights

Tools: `buy_water_right` (`M/A/E`) with `fieldId`, catalog `sourceId`, acres, years, acknowledgement; `test_well` (`M/A/E`). Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | `buy_water_right`/`test_well` registered in the water group | source-verified | `src/farmbench/tools/registry/water.ts#waterToolEntries:107` |
| Reachable | Requires a field and catalog source; cash/land posting | source-verified (design) | `lat.md/land-water.md#Water rights` |
| Executed | `acquireWaterRight` is the handler authority (not a public tool of that name) | source-verified | `src/farmbench/engine/water-rights.ts#acquireWaterRight:222` |
| Effective | Purchase price derives from catalog source limits/flow and acres; right carries annual limit and energy tariff | source-verified | `water-rights.ts#acquireWaterRight`; `#applyIrrigateCompletion` reads `annualLimitMl`/`energyCostCentsPerKwh` |
| Observable/recoverable | Capacity regression acknowledgement required; status shows rights/wells | source-verified (design) | `lat.md/land-water.md` |
| Settled/durable | Right persisted in water seam; cash/land posted | source-verified (design) | `lat.md/state-seams.md`; `src/farmbench/engine/state/water-state.ts` |
| Repeatable/economical | Multiple rights/years possible; payback unproven | not re-probed | — |

## Trace

- **Tool/schema:** fieldId, sourceId, acres, years, optional acknowledgement.
- **Registration/availability:** `M/A/E`.
- **Handler:** `waterToolEntries` → `acquireWaterRight`.
- **Engine mutation:** right appended with annual limit, flow, tariff.
- **Scheduler/Night caller:** annual usage resets/expiry checked at irrigation; drought flow at completion.
- **Persisted state/invariants:** `WaterState.rights`, wells; `assertSensingMarketingWaterState`.
- **Observation/alert:** status and obligations.
- **Ledger/NAV:** cash/land debit; right contributes to value.
- **Source symbol:** `src/farmbench/engine/water-rights.ts#acquireWaterRight`, `#checkIrrigationFeasibility:640`.

## Verdict

Technically functional on read evidence; the public tool is `buy_water_right`, and the engine owner is `acquireWaterRight`.
