# Stage 4 — Spatial and setback interaction

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `water_body`/`waterBody` unconditional exposure | `src/farmbench/engine/community.ts:554-562` | source-verified |
| 0.4 km weights risk only | `src/farmbench/engine/community.ts:588-607` | source-verified |
| Work-order buffer from nearest neighbour | `src/farmbench/tools/work-order-planning.ts:453-458` | source-verified |
| Setback constants without id gate | `engine/water-rights.ts:1022+`, `manure-application.ts:586+` | source-verified |
| Live spray complaint caller | `engine/crop-interventions.ts:285` | source-verified |

## Complete trace

- Water-body exposure is unconditional (NB-02); distance/bearing are advisory weights.
- No tool resolves `neighbour-creek` by id for a hard water setback (CR-01); work orders use the nearest sensitive neighbour generically.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Distance/water flag used — as weight only; hard setback — CR-01/NB-02.

## Findings raised here

- NB-02 (Low), CR-01 (Medium).
