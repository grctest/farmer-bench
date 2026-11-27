# Stage 5 — Best and worst field conditions

Verdict: **Not functional** for the cutter. Weather, soil trafficability and wear multipliers are live generically, but no bloom stage, rain-on-open-bloom, forecast-hold or cooler availability reaches a flower-cut decision or `buildObservation`.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower condition/forecast tool or argument |
| Reachable | Fail | No crop id or cut operation to gate |
| Executed | Fail | `weatherWearMultiplier`/`machineGrounded` run on real weather but have no flower call site |
| Effective | Fail | No bloom-window or grade consequence exists |
| Observable and recoverable | Fail | Observation cannot disclose bloom window, rain risk or next enabling tool |
| Settled and durable | Fail | No condition-dependent cut result to persist |
| Repeatable and economical | Fail | Best/worst cut scenarios cannot be staged |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Daily weather is live | `src/farmbench/engine/weather.ts#dailyWeather`, `#relativeHumidityForDay` | Seeded temperature/rain/humidity/wind; no flower profile | source-verified |
| Forecasts are live | `src/farmbench/engine/weather.ts#forecastWeather` | Bounded intervals; nothing consumes a flower-hold forecast | source-verified |
| Field microclimate is live | `src/farmbench/engine/crop-zones.ts#microclimateForField:1189` | Per-field frost/hail/heat profile for known crops | source-verified |
| Wear multiplier is live | `src/farmbench/engine/machinery.ts#weatherWearMultiplier:152` | Daily condition multiplier; no flower cut caller | source-verified |
| Grounding gate is live | `src/farmbench/engine/machinery.ts#machineGrounded:578` | Condition below `GROUNDED_CONDITION:509` blocks work generically | source-verified |
| Work-window gate is live | `src/farmbench/engine/work-windows.ts#assessWorkWindow` | Smoke/lightning/trafficability statuses for known work | source-verified |
| Soil trafficability is live | `src/farmbench/engine/soil.ts#isTrafficable` | Frozen/wet gates for field work; no bloom-stage coupling | source-verified |
| Observation is live | `src/farmbench/engine/observe.ts#buildObservation:2280` | No flower field block or bloom deadline | source-verified |
| Design intent describes weather risk | `lat.md/weather.md:11`, `lat.md/crops.md:17` | Weather drives risk; no flower bloom window | committed-artifact |

## Full trace

1. **Public tool/action + schema.** Weather/status tools exist (`get_weather`, `get_field_status`); no flower-cut schema argument exists.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no flower weather predicate.
3. **Handler.** No flower cut handler consumes `dailyWeather` or `forecastWeather`.
4. **Engine mutation.** `weatherWearMultiplier:152` and `machineGrounded:578` mutate machine state on real ticks, but only for machines that exist; the cutter is absent.
5. **Scheduler / Night caller.** Work-window and machinery Night passes run; no flower cut order binds to them.
6. **Persisted state + invariants.** No bloom-stage or rain-hit stamp on any lot.
7. **Observation / alert.** `buildObservation:2280` cannot publish a bloom window, rain-haircut warning or cooler prerequisite.
8. **Ledger / NAV settlement.** No grade loss or avoided-loss cash is posted.
9. **Exact symbols / evidence class.** Source rows are **source-verified**; design rows are **committed-artifact**.

## Findings

FCUT-07 (High) applies. The fix must thread bloom stage, rain and cooler capacity into the observation builder before an agent commits to a cut. See `findings-and-fixes.md`.
