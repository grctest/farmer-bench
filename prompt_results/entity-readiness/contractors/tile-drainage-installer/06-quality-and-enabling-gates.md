# Stage 6 - Quality of service and enabling-tool gates

**Claim under test:** the drainage benefit is gated on a real, qualified completion, not a paid booking; field trafficability and water state change through the work order; storm blowouts and outlet maintenance are real follow-up states; and a caller cannot declare the field drained by supplying a label.

## Verdict: Partially functional

The immediate benefit is real and gated on field state (already-tiled and frozen refusals). At Night, the failure case is not gated: a frozen field is charged and honoured without an install (`TD-01`). Blowout and outlet maintenance are live.

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Already-tiled refusal | `hire-contractor.ts:325-332`; `coop-system.ts:736` | source-verified | Pass |
| Frozen-ground refusal | `hire-contractor.ts:333-339`; `coop-system.ts:737` | source-verified | Pass at hire; fail at Night (`TD-01`) |
| Night charges only after success | `coop-system.ts:1159-1279` | source-verified | Fail (`TD-01`) |
| Drainage changes water state | `tile-drainage.ts:180-241`; `src/farmbench/engine/agronomy.ts:1489`; `src/farmbench/engine/spatial/grid-tick.ts:676` | source-verified | Pass |
| Trafficability gain persisted | `tile-drainage.ts:57-65` (documented seam), `drainageNightEffects` reader | source-verified | Pass |
| Storm blowout probability | `src/farmbench/engine/agronomy-field-weather.ts:70-97,160-200` | source-verified | Pass - only for tiled fields |
| Outlet derate/control | `tile-drainage.ts:180-200,225-241` | source-verified | Pass |
| Repair path | `tile-drainage.ts:590-615`; `applyTileRepairCompletion` | source-verified | Pass |
| Caller label cannot declare drainage | Settlement reads the installed field, not caller text | source-verified | Pass |
| Design args ignored | `coop-system.ts:738`; `tile-drainage.ts:70-75` | source-verified | `TD-05` |

## Trace

- **Public tool/action.** `hire_contractor { service: 'tiling' }`, `install_tile`, `repair_tile`.
- **Registration and availability.** M/A/E.
- **Handler.** Immediate install; booked spec.
- **Engine mutation.** `installTile` writes the drainage record.
- **Scheduler/Night caller.** `settleDueContractorBookings`.
- **Persisted state and invariants.** `assertFieldDrainage`.
- **Observation and alerts.** Field tile flag; blowout notice (`agronomy-field-weather.ts:196-199`); observability tool.
- **Ledger/NAV.** Stage 9.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `TD-01` (High), `TD-05` (Medium).
