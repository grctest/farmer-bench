# Findings and fixes

Severity-ranked, all source-verified (no runtime probe; the Bun runtime is not installed here).

## F1 — LOW: documentation drift on `stateHash`'s cached path

- Where: `lat.md/persistence.md` says `stateHash` delegates to `canonicalHashCached`, but `src/farmbench/engine/facade.ts#stateHash` (lines 442–448) calls the uncached `canonicalHash`; `lat.md/design-decisions.md#Immutable state` agrees with the code.
- Why it matters: an auditor reading persistence.md would believe the snapshot hash can go stale under in-place mutation; the code is safer.
- Fix: correct `lat.md/persistence.md` (documentation-only; do not change the code).

## F2 — LOW: the replay timeline does not verify row hashes itself

- Where: `src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline` consumes decoded day-log/event/transcript payloads; row hash verification lives in `src/farmbench/persistence/snapshot-storage.ts#readLedgerRows`/`#readEventRows`.
- Why it matters: a caller that assembles frames from `EventState[]` (no row hashes) gets no tamper check. The CLI store path is verified.
- Fix: document the trust boundary on the function, or accept a verifier callback.

## F3 — LOW: no committed full-year re-run probe
- Where: the golden canary covers 24 ticks and the nightly harness covers sampled drivers; no artifact compares a full scored season byte-for-byte.
- Fix: record a double-run full-year hash chain in the reference artifact (cheap once the harness exists).

## F4 — LOW: opening hash not in the observation
- Where: envelopes carry `stateHash`, but the initial observation payload does not show it before the first action.
- Fix: include `stateHash` in the first observation of a session.

## Verdict

Canonical hashing, manifest verification and replay are consistent and deterministic; the domain-validity gap is closed on all verified paths.
