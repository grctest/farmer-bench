# Stage 2 - Field risk

Does a head-blight-timing adjustment from the growing season persist onto the harvested lot?

## Verdict: Fully functional

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Lot field-DON field | `readonly donRiskPct?: number` on lot state | `src/farmbench/engine/state/storage-state.ts:106` | source-verified |
| Derived from disease pressure | `donRiskPct = Math.round(diseasePressure * 100)` | `src/farmbench/engine/crop-completion-harvest.ts:974` | source-verified |
| Stamped at harvest | spread onto the created lot | `src/farmbench/engine/crop-completion-harvest.ts:1329` | source-verified |
| Carried through inventory moves | haul copies `donRiskPct` | `src/farmbench/engine/crop-haul.ts:596` | source-verified |
| Bounded invariant | in [0,100] | `src/farmbench/engine/state/invariants-foundation.ts:146` | source-verified |
| Advisory to agent | printed as a sample-at-every-outlet block | `src/farmbench/engine/crop-completion-harvest.ts:780` | source-verified |

## Per-stage trace

- **Tool / schema:** harvest work order.
- **Registration / availability:** standard harvest completion.
- **Handler:** `settleHarvest` path in `crop-completion-harvest.ts`.
- **Engine mutation:** lot gains `donRiskPct` (and harvest report fields).
- **Scheduler / Night caller:** synchronous at harvest completion.
- **Persisted state / invariants:** [0,100] validated.
- **Observation / alert:** sample-grade advisory at harvest.
- **Ledger / NAV:** reaches price through later sample-grade settlement.

## Notes

Field risk is persisted from growing-season disease pressure, not recomputed or caller-set later. This stage is complete.
