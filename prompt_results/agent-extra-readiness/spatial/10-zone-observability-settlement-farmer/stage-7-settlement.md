# Stage 7 — Settlement

Drive `applyZoneCompletion`; is the per-zone commit idempotent with no double-counted
settlement?

**Verdict: Functional.** The commit bit is checked first; a repeat call returns the identical
state reference and no event.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `applyZoneCompletion` (`scheduler/zone-commit.ts:66-96`). |
| Reachable | Live from scheduler (`scheduler/index.ts:1064`). |
| Executed | Once per newly completed zone. |
| Effective | `order.committedZones?.includes(zoneId)` → early return `{ state, order, committed: false, event: null }`
  (`zone-commit.ts:75-77`). |
| Observable | `ZONE_COMPLETE` emit event (`zone-commit.ts:85-95`). |
| Settled | `commitZone(order, zoneId)` records the bit. |
| Repeatable | Idempotent by construction. |

## Stage trace

- **Tool/schema:** work-order settlement (engine).
- **Registration/availability:** scheduler system.
- **Handler:** `applyZoneCompletion`, then `applyZoneDECommit`.
- **Engine mutation:** for C-owned ops a proportional field effect (`zoneFactor`,
  `zone-commit.ts:43-46, 99-179`); D/E ops only the bit.
- **Scheduler/Night caller:** scheduler.
- **Persisted state/invariants:** `order.committedZones`.
- **Observation/alert:** `ZONE_COMPLETE` event pushed to effects (`scheduler/index.ts:1074-1076`).
- **Ledger/NAV:** D/E effect through `applyZoneDECommit`.
- **Source symbols:** `scheduler/zone-commit.ts#applyZoneCompletion`.
- **Evidence class:** source-verified.

Minor: the caller ignores `result.order` and calls `commitZone(committed, zoneId)` again
(`scheduler/index.ts:1071`); `commitZone` is idempotent so this does not double-count, but it is
redundant (F10-02).
