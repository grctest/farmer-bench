# Stage 3 — Block

**Stage verdict:** Functional (minor drift)
**Findings:** F-D1
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Blocker | `water-operations.ts#setDrainageBlocked 581-611` | source-verified |
| Pure seam | `tools/registry/water-operations.ts 180-193` | source-verified |

## Complete trace

- **Exposed:** `block`/`unblock` actions
- **Reachable:** tile prerequisite
- **Executed:** both engine setter and `setOutletBlocked` write the same value (idempotent)
- **Effective:** `outletBlocked` reduces `effectiveDrainageCoefficientMmPerDay` to 25%
- **Observable:** `get_drainage_status` omits outlet mode/blocked (F-D1)
- **Settled:** persisted
- **Repeatable:** re-block produces no additional effect

## Fix / next step

Disclose `outletControl`/`outletBlocked`/retention in `get_drainage_status`; remove the redundant second write.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `outletBlocked`. No dispatcher probe, live provider, `bun test` or full suite was run.
