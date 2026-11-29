# Stage 7 — Inspection, failure, repair and weather

**Stage verdict:** Partial
**Findings:** F-C1, F-C4, F-C5
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Infra lifecycle | `infrastructure-assets.ts#inspectInfrastructureAsset / #advanceInfrastructureNight / #repairInfrastructureAsset` | source-verified |
| Cooler in spoilage set | `infrastructure-assets.ts 958-963` | source-verified |

## Complete trace

- **Exposed:** generic infrastructure tools
- **Reachable:** if a cooler existed
- **Executed:** failure/weather paths live in engine; storm caller still omits asset ids
- **Effective:** failed cooler multiplies sale spoilage
- **Observable:** failure notices
- **Settled:** repair clears failure
- **Repeatable:** no reachable cooler to cycle

## Fix / next step

Expose the cooler, then wire storm asset ids and live cooler condition into nightly decay.
