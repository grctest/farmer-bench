# Stage 6 — Breeding and lifecycle timing

**Verdict: fully functional (source-verified).** Incubator → 21-day hatch → chicks → lay, photoperiod/molt and forced molt are real states inside the 365-day horizon.

| Claim | Evidence | Source |
|---|---|---|
| 21-day incubation enforced | source-verified | `poultry.ts:23,212`, `advanceHatcheryNight` |
| `placeChicks` / `advanceLayerProgramNight` | source-verified | `poultry.ts`, `manage_poultry` tool, Night drivers |
| Photoperiod/molt factor | source-verified | `poultry.ts#layerProductionFactor:475` |
| Forced molt timed, recoverable | source-verified | `poultry.ts#startForcedMolt:397`, `MOLT_RECOVERY_DAYS=26:26` |
| 126-day market curve vs 540-day calibrated horizon | source-verified | `livestock-growth.ts:123-134`, `calibrated-livestock.ts:70-75` |

Too-early placement/molt wastes feed; late cull crosses the spent-hen threshold (`livestock-cohorts.ts:1383`). `survivorsAfterDays` is advisory (L-F4). No runtime probe.
