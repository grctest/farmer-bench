# Findings and fixes

Severity-ranked. Every row cites a current-source `path:symbol` pair with its live-caller chain, or a `--seed 1` probe executed this run.

| Severity | Finding | Evidence (label) | Exact fix |
|---|---|---|---|
| Medium | `scheduler.md:61` says rules run "after the scheduler pass"; code runs them before dispatch | `scheduler/index.ts:1858` vs `:2065`; `tick.ts#runTick:80-106`; `scheduler.md:45,61` (source-verified + committed-artifact) | Correct `scheduler.md:61` to "before dispatch in the Night scheduler pass", or reorder code |
| Medium | 5 of 6 rule kinds are advisory-only (`no_execution_seam`) until a serviced, powered asset exists; only `irrigation_timer` proposes work | `automation.ts:503-518` vs `:531-544`; `automation-assets.ts#boundAssetIdsForRules:318-335` (source-verified) | Surface `advisory_only`/seam status in `get_automation_status` and registration result, or add per-kind work-order executors |
| Low | No dedicated agent-visible read of registered rule list with kinds/bound asset ids | `advanced-systems-state.ts#AutomationState:405`, `observe.ts#buildObservation` (source-verified) | Add standing-rule rows to status/observation |

## Now fixed / resolved vs. the prior audit
- **Continuous automation vs. rule-bound asset loop** — resolved in code: `automation.ts:588-626` now executes rule-bound assets and reports `no_enabled_rule` for unbound ones, with `wornAssets` de-duplication (`:564-575`, `:590`). The stale Medium finding "only-rule-bound loop contradicts the continuous claim" no longer holds.
- **Night runner has a live caller / ordered execution** — confirmed: `createSchedulerSystem` at `scheduler/index.ts:1858` is the single caller; no dead-helper finding.
- **`AUTOMATION_RULE_KINDS` completeness** — confirmed six kinds with execution seams; no missing-kind finding.

Note: the earlier "High" severity on the ordering doc mismatch is downgraded to Medium because `scheduler.md:45` already states the correct order; the inconsistency is confined to `:61`.

## Evidence conventions
- **source-verified** = current `src/`/`lat.md/` read this run with a live-caller chain.
- **runtime-probed** = `--seed 1` probe executed this run (see `08-evidence-and-settlement.md`).
- **committed-artifact** = committed docs/constants read this run.
