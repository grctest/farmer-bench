# Stage 7 — Release wiring

Does `scripts/release.ts#runReleaseWorkflow` consult evidence completeness?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Release runs collection? | Yes: `validity-gates --collect ... --out dist/validity-evidence-collection.json` | `scripts/release.ts:140-157` |
| Release runs publish? | Yes: `farmbench publish --evidence dist/validity-evidence.json` | `scripts/release.ts:158-169` |
| Publish consults completeness? | Yes (via `evaluatePublicationGate`) | `src/farmbench/validity/publish-gate.ts:68-80` |
| Release checks collection publishable? | Yes, `release-evidence` guard | `scripts/release.ts:303-312` |

## Trace

- Tool/schema: `RELEASE_COMMANDS`.
- Registration/availability: release workflow.
- Handler: `runReleaseWorkflow` (`scripts/release.ts:193`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: blocked on first nonzero step.
- Observation/alert: `blockedBy`.
- Ledger/NAV: not applicable.
- Source symbol: `scripts/release.ts#runReleaseWorkflow`.
- Evidence class: source-verified.

Verdict: **Fully functional**: completeness is consulted through the publish
step and the collection artifact guard.
