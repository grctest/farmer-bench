# Stage 8: Beneficial and wildlife interaction — `corn_rootworm`

Verdict: **Fully functional (generic wiring)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| beneficial suppression live | `beneficials.ts#cropRelevantBeneficialSuppression:320-342`, `#beneficialSuppression:273,332,339` | source-verified | PASS |
| beneficial factor consumed by quality | `agronomy.ts:451`; `field-work.ts:1380` | source-verified | PASS |
| wildlife floor live | `wildlife.ts#wildlifeFieldFactor:320`; `agronomy.ts:1153` | source-verified | PASS |
| `beneficialFieldFactor` advisory | `beneficials.ts:268-288` | source-verified | PASS — read only |

**Trace/analysis:** `cropRelevantBeneficialSuppression` is called in `agronomy.ts:451` and `field-work.ts:1380`; `beneficialFieldFactor` remains a read-only scouting helper. `economicThresholdPressure` also feeds `wildlife.ts:318`. No caller label can invent a suppression benefit. Generic wiring is live for corn/corn_early hosts; no stage-specific open finding.
