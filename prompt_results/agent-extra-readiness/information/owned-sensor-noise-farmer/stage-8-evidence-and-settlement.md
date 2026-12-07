# Stage 8 — Evidence and settlement

Does the fixed-seed A/B show an advice/decision change plus correct scoring, or is the purchase cosmetic?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Advice changes on a live read | Yes by source arithmetic | `info-advice.ts:543-601`, `sensor-irrigation.ts:203-218` |
| Decision changes | Yes for irrigation work order | `crop-animal-expansion.ts:314-334` |
| Capital scored | Yes | `scoring.ts:234,609` |
| Drift recovery has an effect | **No** | `sensor-irrigation.ts:187-190`; no `recalibrate_sensor` tool |
| A/B re-probed at runtime | **No** | dispatcher probe not authorized |

## Trace

- Tool/schema: `buy_sensor`, `schedule_irrigation`, `get_advice`, `get_sensors`.
- Handler: as in stages 2-7.
- Scheduler/Night caller: `advanceSensorDriftNight` `src/farmbench/engine/machinery-system.ts:685`.
- Persisted state/invariants: sensors in both arrays.
- Observation/alert: `get_sensors`, `get_info_value`, `get_advice`.
- Ledger/NAV: purchase debit; residual in NAV.
- Source symbol: `src/farmbench/engine/sensor-irrigation.ts#advanceSensorDriftNight`.
- Evidence class: source-verified; runtime not re-probed.

Verdict: Partially functional. The purchase is not cosmetic for advice and NAV, but the drift/recalibration loop and forecast-to-gate propagation are broken.
