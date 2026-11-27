# Step 4 — Name functions by effect

Prompt §3.4 requires a function name to state what it returns or mutates, not how it does it.

## Verified already effect-named (no change)

| Symbol | Location | Why it is correct |
|---|---|---|
| `engine/scoring.ts#scoreFarmRun` | :968 | Returns a `FarmScoreBreakdown`; "score" is the effect, not the implementation. |
| `engine/state/invariants.ts#assertStateInvariants` | — | Asserting is the effect; used as the tick-boundary validator in `lat.md/design-decisions.md#Immutable state`. |
| `engine/observe.ts#buildObservation` | :2280 | Builds an observation from settled state; sorted by `compareCodeUnits` (`design-decisions#Hash order`, `@lat:` at :2268). |
| `engine/facade.ts#navSnapshot` | :372 | Cached NAV-only read; name states the returned value, and `lat.md/design-decisions.md:31` documents the trade-off. |
| `runner/dispatcher.ts#isSuccessfulEnvelope` / `#isFailedEnvelope` | :353 / :360 | Predicate type guards. |
| `core/errors.ts#errorMessage` | :178 | Named normalization result. |

## Candidates that need care rather than a rename

- `tools/registry/storage.ts#invoke` (AST scan: module-private function at :1512, large) is named after the dispatch operation, not its effect, but it is the per-group registry handler convention shared by dozens of files (`tools/registry/<group>.ts`). Renaming one handler would break the convention and the registry wiring; leave it.
- `catalog/loader.ts#catalogFingerprint` (:150) states the returned artifact (a fingerprint) — already effect-named. Only its local `info` needs renaming (step 2).
- `runner/dispatcher.ts#envelope` (:619) constructs an envelope; the name states the returned value. Keep the function name; rename only its `ok` flag.

## Conclusion

No exported function rename is justified by current source. The prompt's named targets are already the project's best examples of effect naming; the remaining work is local-variable and flag naming (steps 2–3).
