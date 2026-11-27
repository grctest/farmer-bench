# Step 2 — Excluded fields

**Source-verified**: `src/farmbench/season/manifests.ts#SCORED_ATTEMPT_FIELDS` (lines 28-70) and `#scoredAttemptCore` (lines 78-89).

## Correctly excluded

`latencyMs`, `attemptWarnings`, `telemetryErrors`, `observerErrors`, `contextError` do **not** appear in `SCORED_ATTEMPT_FIELDS`, so they stay on the manifest without entering `contentHash`/`archiveSeal`. `createSeasonManifestBundle`'s `generatedAt` wall-clock timestamp is also outside the seal (only attempts are hashed).

**Runtime probe**:

```
latency ignored: true
warnings included: true
```

(two manifests differing only in `latencyMs` hash identically; differing `warnings` hash differently).

## Included but questionable

`SCORED_ATTEMPT_FIELDS` contains:

- `archivePath` — assigned at `season/attempt.ts:723` as `join(opened.directory, 'archive.json')`, where `opened.directory` is `<dataDir>/runs/<provider>/<model>/<runId>` from `persistence/run-directory.ts#runDirectoryPath` (lines 36-50). This is an **absolute, operator-machine-specific path**.
- `archiveDigest`, `harnessError`, `harnessErrors`, `warnings` (engine fallback diagnostics), `operatorTelemetry`, `seed`, `modelSettings`, `preflight`, `requestCount`, `providerRetries`, `contextTokens`, `contextDegraded`.

**Runtime probe**: two otherwise-identical manifests with different `archivePath`/`archiveDigest` produce different `attemptContentHash` values:

```
with wallclock paths differ: true
6b134899… vs 5e439a01… vs 5c4004fd…
```

## Assessment

- No wall-clock value enters directly, so the literal "wall clock is excluded" statement in `SCORED_ATTEMPT_FIELDS`'s doc comment is defensible only if `dataDir` is identical everywhere — which it is not (settings resolves a platform/XDG default).
- Including diagnostic arrays (`harnessErrors`, `warnings`, `operatorTelemetry`) means a retry that produces a different warning or telemetry count changes the scored-core hash even when the scored outcome is identical. `lat.md/code-quality-improvements.md#Determinism and canonical shape` explicitly excludes `attemptWarnings`, `telemetryErrors`, `observerErrors`, and `contextError` — but not these other diagnostic fields, so the docs are not strictly false; they are incomplete.

## Proposed fix

Split the manifest into a scored core (identity, outcome, score, nav, state hash, usage, committed seed, archive *root* digest) and evidence-only fields (paths, telemetry, warning/fault text). Use the relative archive path or omit it from the hash. Keep `sealManifestContentHashes` structure unchanged. This changes hashes when implemented, so it requires an explicit version bump and reference/golden regeneration — a separate authorized pass, not this audit.
