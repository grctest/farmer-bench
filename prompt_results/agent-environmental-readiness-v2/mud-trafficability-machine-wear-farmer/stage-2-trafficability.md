# Stage 2 — Trafficability (`isTrafficable`, `soilTrafficabilityReason`)

Fieldwork must genuinely be blocked when soil is saturated or frozen.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Reason helper | `frozen` if temp < 2, `saturated` if wet, else `trafficable` | `src/farmbench/engine/soil.ts:464-474` |
| Boolean helper | `soilTrafficabilityReason(soil) === 'trafficable'` | `src/farmbench/engine/soil.ts:677-679` |
| Water ceiling | Available-water fraction `0.85` | `src/farmbench/engine/soil.ts:402` |
| WFPS ceiling | `0.75` | `src/farmbench/engine/soil.ts:410,413-415` |
| Field write | `!floodActive && (soilTrafficable || field.trafficOverride)` | `src/farmbench/engine/agronomy.ts:1412-1416` |
| Tile reopen | Drainage can reopen a field | `src/farmbench/engine/agronomy.ts:1402-1411` |
| Shipped realism note | Wet threshold rarely reached; blocks are freeze-driven | `lat.md/weather.md:63` - note the doc's "~95%" figure is stale; code uses 0.85 PAW / 0.75 WFPS |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** consumed by field status, work windows, scheduler and tool refusals.
- **Registration/availability:** engine helper, always available.
- **Handler:** pure predicate over persisted soil.
- **Engine mutation:** none; agronomy copies the verdict onto the field.
- **Scheduler/Night caller:** scheduler reads `field.trafficable`; machinery Night pass re-checks `frozen`
  directly (`src/farmbench/engine/machinery-system.ts:299-307`).
- **Persisted state/invariants:** the field boolean is derived, not caller-set.
- **Observation/alert:** `trafficability` reason in work-window assessment; `FIELD_NOT_TRAFFICABLE` error text
  (`src/farmbench/core/errors.ts:79`).
- **Ledger/NAV:** none.
- **Source symbol file:line:** `src/farmbench/engine/soil.ts:464-474,677-679`.
- **Evidence class:** source-verified.

## Verdict

**Functional, with a calibration caveat.** The block is real and reason-specific. In the shipped climate the
wet ceiling is rarely crossed, so the "mud" half of this lens is mostly latent while the frozen half is live (F5).
