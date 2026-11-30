# Stage 3 — Capacity in bunches and the entry gate

**Stage verdict:** Functional
**Findings:** none
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Capacity gate | `infrastructure-assets.ts#flowerCoolerCapacityGate 379-421` | source-verified |
| Live caller | `tools/registry/storage.ts#holdFlowers 1073-1088` | source-verified |

## Complete trace

- **Exposed:** `hold_flowers` action
- **Reachable:** serviceable cooler + flower lot
- **Executed:** rejects non-integer/over-capacity with `COOLER_FULL` + `enablingTool`
- **Effective:** accepts only remaining capacity
- **Observable:** returns held/remaining bunches
- **Settled:** lot state writes only on success
- **Repeatable:** re-held lot skips capacity double count

## Fix / next step

No fix required; the prior F-C2 finding is resolved.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructure-assets.ts#flowerCoolerCapacityGate`, `tools/registry/storage.ts#holdFlowers`. No dispatcher probe, live provider, `bun test` or full suite was run.
