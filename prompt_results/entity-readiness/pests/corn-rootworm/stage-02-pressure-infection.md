# Stage 2: Pressure and infection model — `corn_rootworm`

Verdict: **Partially functional (band advisory-only)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| degree-day accumulation | `pests.ts#pestDegreeDaysForDay:445-467` | source-verified | PASS |
| leaf-wetness hours formula | `pests.ts#leafWetnessHours:473-498` | source-verified | PASS |
| infection pressure composition | `pests.ts#diseaseInfectionPressure`; `crop-zones.ts:1505` | source-verified | PASS |
| seeded/bounded persistence | `agronomy.ts:493-554` | source-verified | PASS |
| profile band consumed live | `agronomy.ts:493-554` | source-verified | WARN — V-03 |

**Trace/analysis:** `pestPressureComponents` (`agronomy.ts:493-554`) calls `advancePestPressure` with seeded fixed growth; the profile's `degreeDayThreshold = 550` is absent (V-03). The path is now guild/stage-aware (`:536-553`) — a recent hardening. `pestDegreeDaysForDay` has one advisory caller (`field-work-advisory.ts:145`); `pestDegreeDayPressure`/`pestDailyGrowth` are caller-free. No runtime probe.
