# Stage 1: orientation (seasonal-hiring, v6 re-run)

**Verdict:** Functional (source-only). Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `get_hire_market`, `get_worker_performance`, `get_action_capacity`, `get_upcoming_obligations`, `get_observation` | `tools/registry/labor.ts`, `labor-performance.ts`, `observability.ts`, `finance.ts` | read-only | source-verified |
| Reachable | active-domain labour gating | `availableToolsForState` (`tools/registry.ts`) | M/A/E phase | source-verified |
| Observable | pool depth, wage asks, fatigue, morale, payroll due | `workerPerformanceReport` (`engine/worker-performance.ts`), `buildObservation` (`engine/observe.ts`), `noticeEnablingTool` (`engine/observe-alerts.ts`) | deadlines before Night | source-verified |

## Trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → the five orientation reads expose the seeded candidate pool, skill/reliability/wage asks, crew slots, fatigue, morale and payroll due state. `laborPerformanceToolEntries` and `observabilityToolEntries` carry crew/pay/morale readouts; `noticeEnablingTool` makes rejection hints actionable, so all payroll and retention facts needed before hiring are observable without a hidden status tool. No state mutation or invariant risk at this stage.

Finding link: [H-04](../findings-and-fixes.md#h-04--emergency-reserve-helpers-are-wired-internally-but-not-surfaced-as-a-state-readout).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) H-04 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`.
Changed files: `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/labour-compliance.ts`. Historical stage analysis above is retained; no runtime probe was run.
