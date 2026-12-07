# Gate 5 — Persistent

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Tick persistence | health, condition offset, disease, weight | `livestock-tick.ts:1741-1798` | source-verified |
| Withdrawal | absolute-tick clock | `livestock-health.ts:174` | source-verified |
| Quarantine | disease + bought-in until day | `livestock-sale-gate.ts:465-487` | source-verified |
| Pen/manure | persisted herd pen fields | `HerdState` (`state/herd-state.ts`) | committed-artifact |
| Movement stamps | carried to replacement herd | `migrateHerdHealthStamps` (`livestock-movements.ts:729`) | source-verified |
| Removal history | capped movement log | `HERD_MOVEMENT_CAP` (`lat.md/livestock-systems.md:107`) | committed-artifact |

## Verdict

Functional. Health, weight, disease, withdrawal, quarantine and pen state survive tick,
phase and year boundaries; a replacement herd inherits quarantine/withdrawal stamps.
