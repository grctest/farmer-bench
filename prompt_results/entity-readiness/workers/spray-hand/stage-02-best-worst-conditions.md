# Stage 2 - Best and worst working conditions and assignment

Stage verdict: **Partially functional**.

Good and bad conditions are read from state (weather, stage, neighbour bearing, worker availability) and bad conditions are priced rather than silently accepted. The buffer side of the read is caller-controllable, and skill does not change the outcome.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Weather read | `dailyWeather(seed, day)` -> wind mph, temperature F, rain hours, inversion heuristic (work-order-label-checks.ts:330-370). |
| Crop stage / bloom | `stage = field.cropStand?.stage`; `bloomActive = stage === 'flowering'`; `coloniesForaging = apiary.length > 0 && flowering` (work-order-label-checks.ts:405-450). |
| Neighbour sensitivity | `nearestSensitiveNeighbour` + bearing -> `windTowardSensitive` (work-order-label-checks.ts:370-400; application-constraints.ts:71-100). |
| Worker state | `workerAvailable`, specialty and both certs (scheduler/index.ts:318-415; registry-work-order-activation.ts:320-420). |
| Bad conditions are priced | Non-blocking cuts record a `ComplianceViolation` and warnings (work-order-label-checks.ts:200-260); drift complaints post to neighbour standing (crop-interventions.ts:360-430). |
| Buffer read | `bufferM` is **caller-supplied** and replaces the label buffer (work-order-planning.ts:453-464, 536; work-order-label-checks.ts:462-470) - SPRAY-01. |

## Findings

- **SPRAY-01 (High)** - a caller can pass `bufferM: 0` and disable the buffer hard block.
- **SPRAY-02 (Medium)** - the worker's skill does not enter the application conditions or the drift probability.
