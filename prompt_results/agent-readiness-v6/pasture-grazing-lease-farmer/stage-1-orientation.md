# Stage 1 — Orientation

Persona question: before grazing, can the agent see herd forage demand, leased acres/AUM, standing forage, paddock rest, residual, water, fence and density?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `get_herd_status` (`foundation.ts:136`), `get_field_status` (`observability.ts:460`), `manage_pasture action=status` (`field-work.ts:1481`), `check_rotation` (`housing.ts:1040`), `get_lease_status` (`leases.ts:1751`) |
| Reachable | Pass | read-only, no prerequisites |
| Executed | Pass (source-verified) | handlers read pinned state |
| Effective | Pass | stocking density, rest, residual, water/fence exposed by the same helpers used in grazing |
| Observable/recoverable | Pass | `checkRotation` returns specific codes `FENCE_DOWN`, `WATER_FROZEN`, `PASTURE_REST_REQUIRED` |
| Settled/durable | N/A (read-only) | no mutation |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** the five read tools above.
- **Registration/availability:** one entry each; `*` or phase-appropriate.
- **Handler:** status reads only.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** reads `state.paddocks`, fields (`pastureAcres`, `forageKgHa`), herds, leases; `validatePaddockState` (`housing.ts:359`) guards paddock shape on mutating paths.
- **Observation/alert:** `get_observation` (`observe.ts:315`).
- **Ledger/NAV:** none.
- **Source symbols:** `stockingDensityAuHa`, `grazingDaysAvailable`, `checkRotation`, `leaseNoticeStatus`.
- **Evidence class:** source-verified.

## Notes

Water readiness is disclosed via `check_rotation`'s frozen-water message and `heat_paddock_water`; fence readiness via `fence_check`. The agent can see all four gate inputs before committing a rotation.
