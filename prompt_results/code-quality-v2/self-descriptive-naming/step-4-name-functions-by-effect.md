# Step 4 — Name functions by effect

All six prompt-named functions were inspected and already state their effect or predicate; none should be renamed. [source-verified]

| Symbol | Location | Why it already qualifies |
|---|---|---|
| `scoreFarmRun` | `engine/scoring.ts` | says it returns a score for a run |
| `assertStateInvariants` | `engine/state/invariants.ts` | `assert` + state scope |
| `buildObservation` | `engine/observe.ts:2377` | returns the observation projection |
| `navSnapshot` | `engine/facade.ts` | cached-read name |
| `isSuccessfulEnvelope` / `isFailedEnvelope` | `runner/dispatcher.ts:355,362` | `is*` predicates over envelope arms |

`lat.md/code-quality-improvements.md:50` records the "API/persistence-boundary renames" as deliberately not applied [committed-artifact], consistent with leaving public names untouched. No `src/farmbench/api-manifest.json` change is proposed. [source-verified]
