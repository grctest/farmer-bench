# Stage 1 — Orientation (maintenance-shop farmer)

**Stage verdict: Fully functional (technical).** Status, shop and observation reads are single provider-visible entries returning state-derived condition, hours, countdown, parts ETAs, bay hours and jobs. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_machinery_status` | read, machine ids | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` :690, order 43, phase `M/A/E` | read of `state.machinery.machines` condition/hours/due | Night wear/breakdown mutate the same state | grounded/out-of-service reported | source-verified |
| `manage_shop action=due\|status` | `action`/`verb`, job/lot ids | `src/farmbench/tools/registry/shop.ts#shopToolEntries:22` | read of `maintenanceDue`, `onHandParts`, jobs | `advanceShopNight` (parts arrival, bay reset) | `shopAlerts` events; no `enablingTool` field | source-verified |
| `get_observation` | read, paged | `src/farmbench/tools/registry/observe.ts#observeToolEntries:297` | `buildObservation` | — | deadlines and alerts | source-verified |

## Complete trace

`TOOL_REGISTRY` (`registry.ts:578`) builds an immutable sorted catalog; `TOOL_BY_NAME` throws on duplicate names (:635-644), so no shadow entries exist. `availableToolsForState` (:714) does not gate any of these tools on a domain prerequisite, so a machinery-only opening state sees them. `invokeTool` (`dispatcher.ts:832`) normalizes keys through `normalizeToolArgKeys` (`registry-types.ts:325`) and validates the closed schema before `tool.invoke` at :1434.

`maintenanceDue` (`src/farmbench/engine/shop.ts:204`) iterates `state.machinery.machines`, computes `machineHoursUntilService(machine)`, and returns `{id, kind, label, overdue, hoursUntilService, dueInHours}`. This closes the dated claim that only a boolean `overdue` was exposed. `shopAlerts` (:373) emits `shop:due:*` and `shop:ready:*` events but still carries only `id/kind/message/severity`, so the *next tool* is not named in the alert itself.

## Findings raised in this stage

- No new blocking finding; the enabling-tool omission in `shopAlerts` is folded into MSH-05's residual note rather than raised again.
