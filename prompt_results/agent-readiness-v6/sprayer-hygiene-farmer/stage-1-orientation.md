# Stage 1 — Orientation

Read registered machines, residue, storage expiry, field contamination, REI/PHI,
work windows and next enabling tools before loading or spraying.

## Tools

- `manage_sprayer action=status` (`M/A/E`) — `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`
- `get_field_status` (`*`) — `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`
- `get_spray_stop_status` (`*`) — `src/farmbench/tools/registry/observability.ts`
- `get_notices` (`*`) — observe registry

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `manage_sprayer` is one entry (order 93.1, domain `field_work`, phase `M/A/E`) | source-verified |
| Reachable | `status` action has no prerequisite beyond an optional machineId | source-verified |
| Executed | `status` handler reads `hygieneFor`, `isSprayerMachineRegistered`, `contaminationFactor`, `storageEfficacyFactor` | source-verified |
| Effective | Read-only projection of persisted hygiene state | source-verified |
| Observable | Returns `enabled`, `registered`, `machines`, `rinsateRecords`, `pollinatorNotices`, contamination maps, `storage` with efficacy | source-verified |
| Settled/durable | Reads `state.extendedSystems.sprayerHygiene` directly | source-verified |
| Repeatable | Idempotent read | source-verified |

## Trace

- **Tool/schema:** `manage_sprayer` in `src/farmbench/tools/registry/sprayer-hygiene.ts:26-256`.
  Action selector accepts `action`/`verb`; machine selector accepts `machineId`/`machine_id`.
- **Registration/availability:** single registry entry; phase `M/A/E`; no hidden state.
- **Handler:** `status` case at `src/farmbench/tools/registry/sprayer-hygiene.ts:200-250`.
- **Engine mutation:** none (read).
- **Scheduler/Night caller:** none required.
- **Persisted state/invariants:** `SprayerHygieneState` (`src/farmbench/engine/sprayer-hygiene.ts:107-119`),
  asserted by `assertSprayerHygieneState` (`src/farmbench/engine/state/invariants-extra.ts`).
- **Observation/alert:** `sprayerHygieneAlerts` (`src/farmbench/engine/sprayer-hygiene.ts:931-977`) emits
  per-machine residue (medium), uncontained boom-spill (high) and expired-stock (medium) alerts.
- **Ledger/NAV:** none.

## Assessment

Orientation is **partially functional**. Status is truthful about what is persisted,
but because the per-machine contamination map can be silently dropped on
re-registration (H-36-3) and storage efficacy is computed from unlinked storage lots
(H-36-2), the status surface can report a clean machine or a storage factor that does
not reflect what a spray will actually consume.
