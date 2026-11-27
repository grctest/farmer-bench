# Findings and fixes

Severity-ranked. Each row cites a file/symbol pair with its live-caller chain, or a `--seed 1` probe that was actually run.

| Severity | Finding | Evidence (source or probe) | Exact fix |
|---|---|---|---|
| High | 5 of 6 rule kinds are advisory-only without a serviced asset | automation.ts#runNightAutomations:529-543 no_execution_seam; only irrigation_timer creates work order :501-517 | Add per-kind executors or an explicit advisory_only status field |
| High | Doc says rules run after scheduler pass; code runs them before | scheduler.md:61 vs scheduler/index.ts:1858 then :2065 | Correct doc (or reorder code) |
| Medium | Continuous automation claim contradicts only-rule-bound asset loop | scheduler.md:73 vs automation.ts:586-598 and automation-assets.ts#boundAssetIdsForRules:318-335 | Allow unbound serviced assets or remove claim |
| Low | No dedicated agent-visible standing-rule list read | advanced-systems-state.ts#AutomationState:405; observe surface | Add rule rows to status/observation |

## Evidence conventions
- **Source-verified** = read directly from `src/` or `lat.md/` at audit time; every claim cites `path:symbol` plus its live-caller chain.
- **Runtime-probed** = an actual command was executed for this audit (listed in `08-evidence-and-settlement.md` and `findings-and-fixes.md`).
- **Not probed** = no runtime command was run for that claim; do not treat it as empirically confirmed.
- A published helper with no in-repo caller, an advisory-only notice, or a metric that cannot change a decision is recorded as a finding, not a pass.
