# Stage 4 — Field blocking and work gating

**Stage verdict:** Functional (scheduler fixed)
**Findings:** none
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Gate helper | `infrastructure-service.ts#infrastructureFieldGate` | source-verified |
| Live scheduler consumer | `scheduler/index.ts 826-862` | source-verified |
| Irrigation gate | `tools/registry/field-work-irrigation-gates.ts#failedInfrastructureKinds` | source-verified |

## Complete trace

- **Exposed:** gate is read-only helper, not a tool
- **Reachable:** failed pump with matching `fieldId` or no field scope triggers it
- **Executed:** scheduler calls the gate and emits its code, failed ids/kinds, scope and `enablingTool`
- **Effective:** work order paused with `repair_infrastructure_asset` next step
- **Observable:** reason names failed asset(s) and kind(s)
- **Settled:** pause persists on the order; repair clears the block
- **Repeatable:** unscoped asset reports `scope:'unscoped'`

## Fix / next step

No source fix required; this resolves the prior F-03 finding.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `scheduler/index.ts#infrastructureFieldGate`, `FIELD_BLOCKED_BY_<KIND>`, `repair_infrastructure_asset`. No dispatcher probe, live provider, `bun test` or full suite was run.
