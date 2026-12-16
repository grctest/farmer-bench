# Stage 4 - Precision water (VRI and fertigation)

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `set_variable_irrigation` (crop-animal-expansion 253) and `schedule_fertigation` (349) registered |
| Reachable | Pass - zoned field, multipliers 0.5-1.5, no duplicate zones |
| Executed | Pass (source) - factors persisted and read at settlement |
| Effective | **Partial** - per-zone effective depth is computed, but rights and energy still charge the full ordered mm (`F27-01`) |
| Observable/recoverable | Pass - malformed entries refused |
| Settled/durable | Partial - over-charge persists per event |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| VRI factors are bounded and validated | `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation` | SV |
| Per-zone settlement returns factor, applied, effective mm and acres | `#settleVariableIrrigation` | SV |
| Effective field mm is acreage-weighted from zones | `src/farmbench/engine/water-rights.ts:1808-1820` | SV |
| Rights volume and energy use ordered `appliedMm` and `order.acres` | `src/farmbench/engine/water-rights.ts:1822-1850` (`irrigationVolumeLitres(appliedMm, order.acres)`, `irrigationEnergyKwh({mm: appliedMm, ...})`) | SV |
| Fertigation books both orders atomically and rolls back if fertilizer fails | `src/farmbench/tools/registry/crop-animal-expansion.ts` (`schedule_fertigation`); `lat.md/land-water.md#Farm utilities` | SV |
| Both legs activating in one pass is not promised | `lat.md/land-water.md#Farm utilities` | SV |

## Trace

- Tools: `set_variable_irrigation` (M/A/E), `schedule_fertigation` (M/A/E).
- Availability: management zones/realism zones on the field; bounded factors.
- Handler/engine mutation: writes `field.variableIrrigation`; creates irrigation + fertilizer orders.
- Scheduler/Night: irrigation completion computes settlement.
- Persisted state: bounded per-zone factors; `vriSettlement` seam.
- Observation: per-zone factors.
- Ledger/NAV: energy cost at completion; fertilizer inventory consumed.
- Rejection/recovery: `VALIDATION_ERROR` on duplicate/out-of-band zones; rollback on fertilizer failure.

## Notes

`F27-01`: the pump physically moves the sum of zone depths, so charging the full ordered mm overstates both the right consumption and the energy bill whenever every factor is below 1.
