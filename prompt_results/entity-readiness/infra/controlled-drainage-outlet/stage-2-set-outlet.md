# Stage 2 — Set outlet

**Stage verdict:** Functional
**Findings:** none
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Setter | `water-operations.ts#setDrainageOutlet 559-577` | source-verified |
| Mode gate | `tools/registry/water-operations.ts 144-151` | source-verified |

## Complete trace

- **Exposed:** `mode: free|controlled` validated at the tool
- **Reachable:** tile must exist
- **Executed:** writes `outletControl` and `outletSetDay` once
- **Effective:** retention becomes live on the next flux
- **Observable:** status/observation exposes mode
- **Settled:** persisted on `field.drainage`
- **Repeatable:** re-setting updates the stamp without duplicating effect

## Fix / next step

No fix required.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `outletSetDay`, `water-operations.ts#setControlledDrainageOutlet`. No dispatcher probe, live provider, `bun test` or full suite was run.
