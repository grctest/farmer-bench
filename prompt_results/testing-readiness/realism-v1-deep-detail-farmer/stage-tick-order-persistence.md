# Stage: canonical tick order and grid persistence

Whether Night systems run in one canonical order, diverge loudly, and whether
grid snapshots replay exactly. Runtime not re-probed; source-verified.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Yes | `CANONICAL_SYSTEM_ORDER`, `runTick` exported |
| Reachable | Yes | every dispatched phase |
| Executed | Not re-probed | No runtime probe authorized |
| Effective | Source-verified | set mismatch throws before mutation |
| Observable | Yes | errors name missing/extra systems |
| Settled/durable | Yes | grid snapshots persisted with phase commits |
| Repeatable | Yes | fixed order + content-addressed snapshots |

## Trace

- **Handler:** `CANONICAL_SYSTEM_ORDER`
  (`src/farmbench/engine/tick.ts:33-50`) lists sixteen slots; `runTick`
  (`:87`) advances the clock (`:102-105`), runs systems in order, validates
  order (`:97`), and re-runs invariants by default (`:116-118`).
- **Divergence guard:** `assertSameSystemSet` (`tick.ts:127-141`) compares names
  and throws listing missing/extra systems; `validateSystemOrder` (`:144`)
  enforces sequence. `createStandardSystems`
  (`src/farmbench/engine/systems.ts`) is the assembler.
- **Grid persistence:** `persistGridSnapshots`
  (`src/farmbench/persistence/grid-snapshots.ts`) is wired into snapshot writes
  (`persistence/snapshot-storage.ts:103-104`) and replay reads them
  (`cli/commands/replay.ts:231,355`).
- **Engine mutation:** `runTick` is called from `endPhase`
  (`src/farmbench/engine/facade.ts:344`), so every dispatched phase commits.
- **Observation/alert:** n/a for ordering; a mismatch is a hard `TypeError`.
- **Ledger/NAV:** scoring runs in its canonical slot; no NAV change from order.
- **Evidence class:** source-verified.

## Notes

- `runTick` validates the system *set* and *order* by name, so a differently
  configured instance of the same slot is allowed, but a missing or extra
  physics system cannot silently change results.
