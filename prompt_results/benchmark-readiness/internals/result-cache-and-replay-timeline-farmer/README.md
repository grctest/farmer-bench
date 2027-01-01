# Result cache and replay timeline readiness audit

Narrow audit of runner internals: transcripts and previews, observation/NAV caching, delta baseline, phase control, reflection, guards, failure classification, snapshots/perturbation, provenance, commit/concurrency helpers, replay timelines and scripted recovery.

Design references read: `README.md`, `lat.md/runner-internals.md` (all sections), and the relevant scoring/provenance sections referenced there.

## Documents

- [Stage 01 — Transcripts and previews](stage-01-transcripts-and-previews.md)
- [Stage 02 — Observation cache](stage-02-observation-cache.md)
- [Stage 03 — Delta baseline](stage-03-delta-baseline.md)
- [Stage 04 — Phase control](stage-04-phase-control.md)
- [Stage 05 — Reflection](stage-05-reflection.md)
- [Stage 06 — Guards and limits](stage-06-guards-and-limits.md)
- [Stage 07 — Failure classification](stage-07-failure-classification.md)
- [Stage 08 — Session snapshots and perturbation](stage-08-session-snapshots-and-perturbation.md)
- [Stage 09 — Results and provenance](stage-09-results-and-provenance.md)
- [Stage 10 — Concurrency and commits](stage-10-concurrency-and-commits.md)
- [Stage 11 — Replay timeline](stage-11-replay-timeline.md)
- [Stage 12 — Scripted recovery](stage-12-scripted-recovery.md)
- [Stage 13 — Evidence](stage-13-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Result at a glance

- Transcript capping (5,000), large-result bounding (512 KiB), delta observations, cache identity, phase sleep, snapshot rollback, perturbation round-trip, semaphore semantics, replay ordering and seed-leak rejection all behaved as documented in deterministic probes.
- `cachedObservation` cache-verification compares only a handful of scalar fields, and `assertPublicArtifactDisclosesNoSeed` accepts an empty seed array rather than failing closed on an empty derived set.

## Implementation status

Both flagged gaps are fixed and verified (see [Findings and fixes](findings-and-fixes.md#implementation-status) and [Verification](verification.md)):

- `assertPublicArtifactDisclosesNoSeed` now fails closed on an empty seed set, and the manifest/attempt seed derivations fail closed when no seed value is available.
- `FARMBENCH_VERIFY_CACHE=1` now compares the full cached observation against a fresh build, catching deep in-place mutation without scalar drift.

All other runner-internals seams audited here remain live and verified. No blocked items remain.
- All named helpers were traced to live callers except the API-only `createRunResultRecord`-adjacent surfaces already noted in their stage docs.
