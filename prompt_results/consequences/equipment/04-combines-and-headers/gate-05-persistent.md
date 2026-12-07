# Gate 5 — Persistent

| Field | Value |
|---|---|
| Persisted state | lot grade/value, combineSettings, calibrationDays, header condition, outOfService/readyTick |
| Boundary | crop-year rollover; stored lot |
| Evidence class | source-verified (state) / not re-probed (rollover) |

Assessment: lot quality and machine settings persist in state. A year-boundary
regrade was not observed in the read code but was not runtime-verified.
