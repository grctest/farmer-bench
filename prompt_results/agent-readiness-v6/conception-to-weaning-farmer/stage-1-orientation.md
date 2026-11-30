# Stage 1: orientation (conception-to-weaning, v6 re-run)

**Verdict:** Functional (source-only). Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `get_herd_status`, `get_observation`, `manage_livestock action=inspect`, `growth_curve`, `reserves` | `tools/livestock/livestock.ts#livestockToolEntries`, `tools/registry/observability.ts` | read-only after ownership | source-verified |
| Reachable | livestock availability gate | `availableToolsForState` (`tools/registry.ts`) | M/A/E | source-verified |
| Observable | species, age, condition, gestation day, calving risk, neonatal state | `buildObservation` (`engine/observe.ts`), `noticeEnablingTool` | sale blocks in alerts | source-verified |

## Trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → the livestock reads unlock only after ownership and disclose species, age, condition, health, feed/water cover, breeding status, gestation day, calving risk and neonatal state. Cohort/individual paging under `realism_v1` does not hide sale or withdrawal blocks because `buildObservation` and `noticeEnablingTool` carry them. No state mutation at this stage.

Finding link: none (stage 1 has no open finding).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`.
Changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/observe-views.ts`. Historical stage analysis above is retained; no runtime probe was run.
