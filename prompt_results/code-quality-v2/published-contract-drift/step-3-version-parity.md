# Step 3 — Version parity

Evidence: **[SRC]**.

- `src/farmbench/version.ts:6` comment: `Engine simulation version; replay hashes change when this changes.` [SRC]
- `lat.md/public-api.md:31`: `Changing the engine version changes replay hashes, so attempt settlement stamps it into result provenance as engineBuildHash and into cliRunnerIdentity…` [SRC]
- Implementation: `canonical.ts#canonicalHash:41` uses only `CANONICAL_VERSION = 1`; `SCORED_ATTEMPT_FIELDS` has no engine field; `season/attempt.ts:349-350` writes `engineBuildHash: ENGINE_VERSION` and `cliRunnerIdentity: farmbench <ENGINE_VERSION>` — **provenance only**. [SRC]

Finding 2 stands: both the source comment and the doc over-claim. **Fix (docs-only)**: state that `ENGINE_VERSION` changes `resultProvenanceFingerprint` and adapter-drift classification, not replay/state hashes. If hash invalidation is actually intended, add `ENGINE_VERSION` to the canonical domain prefix as a separate hash-changing change with golden/reference regeneration.
