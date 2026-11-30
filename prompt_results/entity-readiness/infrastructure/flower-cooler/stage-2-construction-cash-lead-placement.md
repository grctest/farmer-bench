# Stage 2 — Construction: cash, lead and placement

**Stage verdict:** Partial (unreachable)
**Findings:** F-C1, F-C4
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Builder posts cost | `infrastructure-assets.ts#buildFlowerCoolerStructure 423-487` | source-verified |
| Build tool enum | `tools/registry/structures.ts 315-323` | source-verified |

## Complete trace

- **Exposed:** builder debits `FLOWER_COOLER_CAPITAL_CENTS` once and creates condition-100 asset + resale basis
- **Reachable:** no tool exposes the builder
- **Executed:** unreachable
- **Effective:** unreachable
- **Observable:** no build result disclosed
- **Settled:** posting exists but cannot fire
- **Repeatable:** duplicate guarded in builder

## Fix / next step

Expose a build action; keep the single capital posting and add lead-time disclosure.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — F-C1 no build tool reaches buildFlowerCoolerStructure**. Current authority/authorities: `infrastructure-assets.ts#buildFlowerCoolerStructure (no tool caller)`. No dispatcher probe, live provider, `bun test` or full suite was run.
