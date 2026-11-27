# Findings and fixes

Severity-ranked. Each row cites a file/symbol pair with its live-caller chain, or a `--seed 1` probe that was actually run.

| Severity | Finding | Evidence (source or probe) | Exact fix |
|---|---|---|---|
| Medium | `applyZoneCompletion` does not stamp the commit bit first; caller does it after the effect | zone-commit.ts#applyZoneCompletion:65-91 + live caller scheduler/index.ts:980/987; `void commitZone` at :89 | Call commitZone inside applyZoneCompletion before effects, or correct scheduler.md claim |
| Medium | No public observation of composed multiplier / zone spatial-health delta | observe.ts#buildObservation (no field); scheduler/index.ts:1012 notifyZoneCommits memo-only | Add zoneComposition + spatial-health delta to observation/status view |
| Low | Dead published seam `void commitZone` | zone-commit.ts:19 import, :89 `void commitZone` | Remove unused import/statement or actually call it |
| Low | D/E-gated commits emit ZONE_COMPLETE with no multiplier effect | zone-commit.ts:81 isZoneCommittableOp gate; doc scheduler.md:29 | Document explicitly in agent-facing notice that multiplier only moves for six C-owned ops |

## Evidence conventions
- **Source-verified** = read directly from `src/` or `lat.md/` at audit time; every claim cites `path:symbol` plus its live-caller chain.
- **Runtime-probed** = an actual command was executed for this audit (listed in `08-evidence-and-settlement.md` and `findings-and-fixes.md`).
- **Not probed** = no runtime command was run for that claim; do not treat it as empirically confirmed.
- A published helper with no in-repo caller, an advisory-only notice, or a metric that cannot change a decision is recorded as a finding, not a pass.
