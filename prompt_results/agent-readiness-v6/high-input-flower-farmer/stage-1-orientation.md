# Stage 1 — Orientation (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

The agent can see covered acres, climate/humidity, stand state, transparent bloom alerts, crop compatibility, and the next enabling tool before committing capital.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| protected-structure status | `get_protected_structure_status`, `engine/protected-cultivation.ts` | source-verified | supported |
| climate/humidity readout | `get_climate`, `engine/greenhouse-climate.ts` | source-verified | supported |
| field/stand readout | `get_field_status`, `observabilityToolEntries` | source-verified | supported |
| bloom alerts | `engine/observe-alerts.ts#domainObservationAlerts` | source-verified | supported |
| flower compatibility / enabling tools | `engine/flower-enterprise.ts#flowerEnterpriseObservation` | source-verified | supported |
| profit levers | `get_profit_levers` | source-verified | supported |

**Trace:** registry entries → `TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; availability via `availableToolsForState`; dispatch via `invokeTool` + `validateToolArgs`/`normalizeToolArgKeys`. All are read-only observation with no capital precondition.

**Verdict: supported (no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `CROP_POLLINATION`, `requiredHivesPerAcre`, `canonicalPollinationFactor`, `bloomSprayHiveRisk`, `contractBloomSpray`. Historical stage analysis above is retained.
