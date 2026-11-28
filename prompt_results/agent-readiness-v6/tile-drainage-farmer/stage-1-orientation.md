# Stage 1: Orientation — tile-drainage-farmer

## Stage verdict

Fully functional (source-verified); prior L-63-1 resolved.

## Scope

`get_field_status`, `get_drainage_status`, `manage_water_ops action=status`, `get_infrastructure_status`: waterlogging, outlets, blowouts, condition and inspection dues with enabling tools.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Single registrations for field/drainage/infrastructure/water status | source-verified |
| Reachable | No hidden prerequisite for reads | source-verified |
| Executed | Read-only handlers | source-verified |
| Effective | `get_drainage_status` publishes outlets, blowout and `enablingTool: 'repair_tile'`; observation now fills drainage fields via `projectFieldBlocks` | source-verified |
| Observable | Alerts and enabling tools disclosed | source-verified |
| Settled | Read-only | source-verified |
| Repeatable | Stable | source-verified |

## Positive path

An agent sees waterlogging, outlet state, blowout status, condition and the `repair_tile` enabling tool.

## Negative / guard path

No drainage record yields neutral/default outlet fields; unknown field returns `UNKNOWN_FIELD`.

## Exact source citations

- src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries (get_drainage_status, line 818)
- src/farmbench/engine/observe-views.ts#projectFieldBlocks (drainage fields, lines 1855-1874)
- src/farmbench/tools/registry/observability.ts#observabilityToolEntries

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
