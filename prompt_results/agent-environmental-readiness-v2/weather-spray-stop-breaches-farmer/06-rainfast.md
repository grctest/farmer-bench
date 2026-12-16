# Stage 6 — Rainfast

Question: does post-spray rain revoke efficacy and force rework?

## What works

- **source-verified** `src/farmbench/engine/application-constraints.ts#rainfastMet(hoursSinceRain,
  requiredHours)` is `hoursSinceRain >= requiredHours`, and `checkApplicationLabel` refuses a booking when the label's rainfast window has not elapsed since the last rain (`rainfastMet` at lines 538 and 1493).
- **source-verified** the label table carries per-product `rainfastHours`, and the spray booking gate reports the blocking reason.

## Gaps

- **source-verified** `rainfastMet` is a pre-application gate: nothing checks *rain after* the application. A pass sprayed just before a storm keeps full efficacy, so the "post-spray rain revokes efficacy" half of the lens is missing (the prompt notes no post-spray washoff is wired).
- There is no wash-off fraction or rework order generated from a rain event after spraying.

## Fix

- Record the application clock on the field's spray record and, in the next rain settlement, apply a wash-off efficacy haircut (or raise a `SPRAY_WASHOFF` rework alert) when rain falls inside the label's rainfast window.
