# Stage 1 — Orientation (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

The agent can see candidate depth, wage asks, current crew, skill, exposure, capacity, and the next enabling tool before the bloom peak.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| hire market | `get_hire_market`, `tools/registry/labor.ts#laborToolEntries` | source-verified | supported |
| org chart / crew | `get_org_chart` | source-verified | supported |
| worker exposure / performance | `get_worker_exposure`, `get_worker_performance` | source-verified | supported |
| action capacity | `get_action_capacity` | source-verified | supported |
| observation / enabling tools | `engine/observe.ts#buildObservation`, `crewPayRampProjection` | source-verified | supported |

**Trace:** read-only entries → `TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; availability via `availableToolsForState`; dispatch via `invokeTool` + validation/normalization.

**Verdict: supported (no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `applyFlowerHarvestCompletion` (Flower cut labour line), `setStandingDuty`, `handHarvestLabourRequirementForCrop`, `workerSkillFactor`. Historical stage analysis above is retained.
