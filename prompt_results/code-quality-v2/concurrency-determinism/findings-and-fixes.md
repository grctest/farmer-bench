# Findings and fixes — concurrency determinism (current source)

Severity-ranked; all fixes are prose proposals, none applied. **[SRC]** source-verified, **[RT]** runtime-probed, **[ART]** committed-artifact.

## Previously reported — now resolved
### RESOLVED (was F1, High): `createSession` mutated shared run state outside the semaphore
`src/farmbench/runner/dispatcher.ts:379-388` now clones `run` and `run.state` before assigning the `marketRhythm` default. Two sessions built from one `FarmRun` no longer share a mutated object, so a scheduling decision cannot leak into a canonical hash. [SRC]. No fix remains.

## Current findings

### F1 — Medium **[SRC]** "Bit-identical" wording exceeds the tested invariant for >=2 workers
**Locations**: `src/farmbench/engine/spatial/parallel/kernels.ts:55-58`; `tests/unit/parallel-determinism.test.ts:52-66` (compares only `checksumScalar`, 6 dp); `lat.md/spatial-internals.md:5`; `lat.md/spatial-realism.md:25`; `lat.md/tests/unit.md:43`.
Prior probing showed 0/1 workers raw-equal while 2/4/8 differ at ~1e-16 with equal 6-dp checksums; the suite passes 2/2 [RT]. The defect is unqualified wording, not a hash failure.
**Fix**: scope the claim to the 0/1 pair and state 6-dp checksum parity for >=2 workers in each listed location; optionally add a raw-equality assertion for `nightCloseSync` vs `nightCloseShardedInline`. No engine math change.

### F2 — Low **[SRC]** `snapshotSessionGrid` iterates the grid store unsorted
**Location**: `src/farmbench/runner/session-commit.ts#snapshotSessionGrid:28-43`.
The record-array order follows Map insertion order. `gridLiveChecksum` sorts keys, so telemetry is order-independent, but a future seal over the array could inherit scheduling order.
**Fix**: sort `[...store.entries()]` by key before building `records`; add a two-insertion-order equivalence test. Pure ordering change.

### F3 — Info **[SRC]** Concurrency primitives and checkpoint arithmetic are correct
FIFO wake, abort-splice, idempotent release (`semaphore.ts:19-108`), `Math.max` checkpoint merge (`session-commit.ts:68-70`), exact transcript slice/drop (`:111-112`), and full mutable-seam snapshot all match `lat.md/runner-internals.md`. No fix.

### F4 — Info **[RT]** Validation blockers outside scope
`file-size`, `cycles`, `api:check`, `reference:check`, and golden catalog-hash drift fail on the current tree; none were caused by this analysis and none were edited away. `lat check` passes.
