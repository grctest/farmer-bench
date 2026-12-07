# Stage 3: Completion

Does `applyZoneCompletion` fold exactly one zone into the field result?

**Verdict: Functional.**

| Trace field | Evidence |
|---|---|
| Tool/schema | `applyZoneCompletion(state, order, zoneId, clock)` (`zone-commit.ts:66-96`) |
| Registration/availability | exported; live caller `scheduler/index.ts:1064` |
| Handler | refuses incomplete zone (`:72-74`); commit-bit check (`:75-77`); fraction `zone.acres/order.acres` (`:78-80`); C-owned effect (`:82-84`) |
| Engine mutation | one `applyProportionalFieldEffect` for committable ops; always `commitZone` on the returned order (`:92`) |
| Scheduler/Night caller | advance loop iterates `newlyCompletedZones(order, advanced)` (`scheduler/index.ts:1059-1091`) |
| Persisted state/invariants | returned order carries the commit bit; state carries the field mutation |
| Observation/alert | `ZONE_COMPLETE` event pushed as an effect (`zone-commit.ts:85-89`, `scheduler/index.ts:1074-1076`) |
| Ledger/NAV | none directly |
| Source symbol | `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` |
| Evidence class | source-verified |

For each newly completed zone the caller commits the bit, then runs the D/E companion. The C path itself is exactly-once because the bit check precedes the mutation and the mutation and bit are returned together (atomic within the pure call).
