# Stage 5 — Boundary

**Verdict:** Fully functional. Recovery restores owner hours through the lifecycle night pass, and owner death ends the run via a documented terminal condition consumed by the facade and operations tool, without a harness crash.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Recovery night pass | `src/farmbench/engine/owner-lifecycle.ts#advanceOwnerIllnessNight:185`; caller `labor-system.ts:685` | source-verified | pass |
| Illness-day countdown | `owner-lifecycle.ts#advanceOwnerIllnessDay:120` | source-verified | pass |
| Death terminal predicate | `owner-lifecycle.ts#isRunOverByOwnerDeath:172` | source-verified | pass |
| Terminal consumers | `src/farmbench/engine/facade.ts:312`; `tools/registry/operations.ts:837` | source-verified | pass |

## Complete trace

- **Exposed:** owner status and run-over state disclosed by status tools.
- **Reachable:** illness seam must be present; healthy owner is never made ill by an uncaused draw (`owner-lifecycle.ts:181-183`).
- **Executed:** recovery notice `OWNER_ILLNESS_RECOVERED` posted on the day labor returns.
- **Effective:** owner labor factor returns to 1; death sets a terminal condition the facade honors.
- **Observable/recoverable:** notices name the recovery/terminal event; no hidden state.
- **Settled/durable:** lifecycle persists across ticks/year boundary.
- **Repeatable/economical:** a fresh run resets the lifecycle; no harness fault source-identified.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `advanceOwnerWellbeingTick`, `rollOwnerInjury`, `requiredHiredCoverageShare` (0 callers), `ownerWorkOutcome`. Historical stage analysis above is retained.
