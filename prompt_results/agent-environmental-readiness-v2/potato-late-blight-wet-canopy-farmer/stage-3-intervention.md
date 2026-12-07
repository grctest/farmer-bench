# Stage 3 — Intervention

Does a timely spray or resistant variety change the persisted pressure rather
than only a notice?

## Evidence matrix

| Capability | Wired? | Source | Evidence class |
| --- | --- | --- | --- |
| Spray tool exists (`spray_field`) | Yes | `src/farmbench/engine/agronomy.ts:494`, `crop-operations.ts:805` | source-verified |
| Spray changes persisted `blightPressure` | No | `agronomy.ts:1511-1514` is the only writer of `cropQuality` | source-verified |
| Spray enters harvest timing multiplier | Yes | `crop-completion-harvest.ts:981-1003` | source-verified |
| Protectant window helper | Yes | `src/farmbench/engine/crop-completion.ts:1316-1348` | source-verified |
| Resistant-variety blight input | Not found in traced path | `crop-quality.ts`, `crop-completion-harvest.ts` | source-verified (absence) |

## Per-stage trace

- **Tool/schema:** `spray_field` work order with `spray_field` effect data.
- **Registration/availability:** spray is a first-class work operation.
- **Handler:** `src/farmbench/engine/crop-operations.ts` spray completion.
- **Engine mutation:** spray updates spray applications / resistance stamps;
  it does **not** write `field.cropQuality.blightPressure`.
- **Scheduler/Night caller:** agronomy Night pass rewrites pressure from weather
  and history only.
- **Persisted state/invariants:** pressure remains a pure weather/history value.
- **Observation/alert:** protectant window alert via `pestForecastAlerts`
  (`pests.ts` CROP_SPRAY_WINDOWS, `:1250-1282`).
- **Ledger/NAV:** spray cost posts; yield/value benefit only at harvest.
- **Source symbol:** `potatoBlightTimingAdjustment`
  (`src/farmbench/engine/crop-quality.ts:1996`).
- **Evidence class:** source-verified.

## Assessment

Intervention is *half* wired. A fungicide completed inside the pressure window
changes the harvest `diseaseFactor`/grade (`potatoBlightTimingAdjustment`,
`crop-completion-harvest.ts:993-1003`), so it does have a real economic
consequence. But it never feeds back into the persisted pressure the field
readout shows, and no resistant-variety blight input was found. An agent that
sprays and then re-reads pressure sees no change, which is misleading. Recorded
as FB-PLB-01 (High).
