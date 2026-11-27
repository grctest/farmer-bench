# Findings and fixes

Severity-ranked. Each row cites a file/symbol pair with its live-caller chain, or a `--seed 1` probe that was actually run.

| Severity | Finding | Evidence (source or probe) | Exact fix |
|---|---|---|---|
| Medium | `coverageGridForOrder` returns null silently for cols>cap / non-standard cellM | work-orders.ts#coverageGridForOrder:795-804; compensating note only at :1031-1039 for cells>cap | Emit note at null site or return a reason object |
| Medium | `assertCoverageInvariants` not called after each zone commit | work-orders.ts:966,1056 (advance only) vs scheduler/index.ts:974-1013 (commit loop) | Add assertion in commit loop or fix doc claim |
| Low | Fallback visible only as free-text effect, no structured cap trigger | work-orders.ts:768-782; scheduler/index.ts:954-966 | Add capTrigger/cells/runs fields to the effect data |
| Low | No agent-facing coverage-encoding readout | observe surface lacks run/cell counts | Expose coverageEncoding in status view |

## Evidence conventions
- **Source-verified** = read directly from `src/` or `lat.md/` at audit time; every claim cites `path:symbol` plus its live-caller chain.
- **Runtime-probed** = an actual command was executed for this audit (listed in `08-evidence-and-settlement.md` and `findings-and-fixes.md`).
- **Not probed** = no runtime command was run for that claim; do not treat it as empirically confirmed.
- A published helper with no in-repo caller, an advisory-only notice, or a metric that cannot change a decision is recorded as a finding, not a pass.
