# Stage 1 — Orientation

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `observability.ts#get_field_status/#get_action_capacity/#get_machinery_status`; `machinery.ts#get_contractor_market`; `registry/harvest-logistics.ts#manage_harvest(status)` | one entry each | source-verified |
| Reachable | `registry.ts#availableToolsForState`; M/A/E phase | state-derived | source-verified |
| Executed | `dispatcher.ts:1291` → handlers | read-only status | source-verified |
| Effective | `harvest-logistics.ts#harvestLogisticsAlerts:227` | alerts advisory | source-verified |
| Observable | cart/crew/straw status returned | visible | source-verified |
| Settled | read-only | n/a | source-verified |
| Repeatable | read-only | n/a | source-verified |

## Complete trace

Status returns `carts`, `crews`, `strawFates` and alert ids from `logisticsFor`/`harvestLogisticsAlerts`. Advisory records do not consume scheduler slots. No finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`. Historical stage analysis above is retained; no runtime probe was run.
