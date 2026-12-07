# Stage: irrigation scheduling and water operations

Whether irrigation is priced, stage-weighted, uniformity-adjusted and schedulable
within the annual right. Runtime not re-probed; source-verified.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Yes | irrigation order tools, `manage_water_ops`, VRI, fertigation |
| Reachable | Yes | registry entries and Night settlement |
| Executed | Not re-probed | No runtime probe authorized |
| Effective | Source-verified | volume, stage weight, uniformity, energy cost applied |
| Observable | Yes | order previews and status reads |
| Settled/durable | Yes | Night tick posts water and energy |
| Repeatable | Yes | deterministic from state + weather |

## Trace

- **Tool/schema:** `manage_water_ops` (`tools/registry/water-operations.ts:87`),
  `setVariableIrrigation` (`engine/variable-irrigation.ts:136`),
  fertigation via the crop-animal expansion group (`lat.md/tool-catalog.md:63`).
- **Handler:** `irrigationVolumeLitres` (`engine/water-rights.ts:774`),
  `irrigationStageWeight` (`:839`), `pivotUniformityFactor` (`:883`),
  `irrigationEnergyCostCents` (`:800`).
- **Engine mutation:** settlement computes applied mm from well capacity and the
  annual limit (`water-rights.ts:1672-1771`), applies the stage weight
  (`:1724`) and uniformity factor (`:1729`), and posts energy cost (`:1786`).
- **Scheduler/Night caller:** `advanceWaterOpsNight`
  (`engine/water-operations.ts:417`) resolves armed frost protection and
  water operations on the Night tick; frost protection is armed in the Evening
  (`lat.md/simulation.md`, provider prompt at
  `src/farmbench/providers/prompt.ts:631`).
- **Persisted state/invariants:** irrigation orders and water-ops state are
  persisted on the water seam and validated.
- **Observation/alert:** `get_water_status`, moisture/imagery estimates and
  frost alerts reach `buildObservation`.
- **Ledger/NAV:** water use debits cash for energy/pumping and draws down the
  annual right; a right is a NAV asset.
- **Evidence class:** source-verified.

## Notes

- `pivotUniformityFactor` returns `{ factor, clogged }`; a clogged pivot lowers
  the effective applied depth, so the same ordered mm costs more water for less
  crop benefit.
