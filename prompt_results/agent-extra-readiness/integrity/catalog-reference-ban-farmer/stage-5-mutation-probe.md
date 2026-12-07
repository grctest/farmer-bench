# Stage 5 - Mutation probe

Alter a catalog register between sessions and check whether a stored run's behavior changes.

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `restoreRun` catalog-hash check |
| Reachable | Yes | source-verified | `facade.ts:260-288` |
| Executed | Not re-probed | - | requires two sessions with an edited catalog |
| Effective | Yes for shared references | source-verified | state holds ids; hash mismatch rejected |
| Observable/recoverable | Yes | source-verified | `TypeError` names the mismatch |

## Stage trace

- Tool/schema: restore path (`RestoreRunOptions`).
- Registration/availability: public run API.
- Handler: `restoreRun` compares `options.catalogHash` to the freshly loaded catalog hash (`facade.ts:262`).
- Engine mutation: none before the check.
- Scheduler/Night caller: not applicable.
- Persisted state/invariants: `assertStateInvariants` and `assertNoCatalogReferences` after clone (`facade.ts:278-279`).
- Observation/alert: mismatched catalog is a hard `TypeError`.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/engine/facade.ts#restoreRun`.
- Evidence class: source-verified.

## Assessment

A catalog edit changes `catalog.hash`, so restoring a run against the edited catalog is refused before any state is used. A stored run therefore cannot silently change meaning through the normal restore path. The residual risk is a run persisted through the raw store without the facade guard (FB09-H1), where behavior after manual reload is not protected by this hash check.
