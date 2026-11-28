# Stage 4 — Damage and replant (planting-window farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Partially functional.**

Crusting emergence loss, frost kill, population triggers and season feasibility are persisted by agronomy/Night and consumed by `get_replant_advice`; the partial result is the caller-steerable read path (V28-02).

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| Replant trigger curve | `timing-curves.ts#replantTriggered` | source-verified |
| Crust loss curve | `timing-curves.ts#crustingEmergenceLossFraction` | source-verified |
| `get_replant_advice` handler | `observability.ts#getReplantAdvice:2448-2519` | source-verified |
| Persisted stand fields | `observability.ts:2464,2486-2488,2511-2512` | source-verified |
| Replant via `plant_field` | `field-work.ts#fieldWorkToolEntries` | source-verified |
| Night/agronomy damage | `agronomy.ts#createAgronomySystem` | source-verified |

## Complete trace

- **Public tool/action & schema:** `get_replant_advice` (`*`, read-only) and `plant_field` replant path; both single-registered.
- **Registration & availability:** `observability.ts#observabilityToolEntries` / `field-work.ts#fieldWorkToolEntries`; `phase:'*'`.
- **Handler:** `getReplantAdvice` reads `field.cropStand`; caller `plantingDay` wins over `stand.plantingDay` (`:2469-2472`), caller `rainMmLast48h` wins over `stand.crustRain48hMm` (`:2485-2488`); `replantRecommended` prefers persisted value (`:2511-2512`).
- **Engine mutation:** none for the read tool; replant execution mutates state via a new planting work order and zone terminate/replant paths.
- **Scheduler/Night caller:** agronomy Night persists `crustLossPct`/`replantRecommended` on the stand.
- **Persisted state/invariants:** stand fields read; no write on the read path.
- **Observation/alert:** returns `crustLossPct`, `replantRecommended`, `replantFeasible`, `enablingTool:'plant'`.
- **Ledger/NAV settlement:** failed replant attempts are non-destructive (rejection before work-order creation).
- **Exact source symbols:** `observability.ts#getReplantAdvice`, `timing-curves.ts#replantTriggered/#crustingEmergenceLossFraction`, `agronomy.ts#createAgronomySystem`.

**Finding:** V28-02 (Medium) — when `stand.replantRecommended` is absent, a caller planting day/rain can change the verdict; the response echoes the caller day. Damage persistence and feasibility itself are source-supported.
