# Deep Dive — Evidence, Provenance, and Measurement

What each published artifact proves, where the chain is weaker than it appears, and how to make measurements defensible.

---

## 1. The provenance chain

A scored attempt carries several independent hashes:

| Field | Built by | Covers | Bound into |
|-------|----------|--------|------------|
| `catalogHash` | `catalog/loader.ts#buildCatalogBundle` | all catalog data | result provenance, run meta |
| `rulesHash` | `canonicalHash(runConfig)` (`season/orchestration.ts`) | resolved ruleset/config | result provenance |
| `SCORING_POLICY_HASH` | `engine/scoring.ts:289` | haircuts, bases, version | result provenance |
| `ENGINE_VERSION` | `version.ts#ENGINE_VERSION` | build identity | result provenance |
| `stateHash` | `engine/facade.ts#stateHash` | full canonical state | manifest, snapshots |
| `contentHash` | `season/manifests.ts#attemptContentHash` | manifest core | season manifest |
| `archiveDigest` | `persistence/archive.ts` root | artifact tree | sealed manifest |
| result seal | `runner/results.ts#createSealedRunResultRecord` | provenance + score | result record |

**Strength:** every link is deterministic and locale-independent.

**Weakness:** the links are not all *verified together*:

* `contentHash` is computed before `archiveDigest` is known; sealing recomputes over a core that includes it. A manifest can be rewritten without revalidating the archive.
* `validity/gates.ts` consumes booleans such as `checksumValid` and `reportMatchesSavedScore` from evidence; it does not recompute them.
* `stateHash` proves bytes were not edited; `assertStateInvariants` proves domain validity, but persistence reads do not call it.
* `rulesHash` is derived from `runConfig` in provenance while the run state was built from `applyRunConfigToState`; drift between the two is not asserted.

---

## 2. Verification matrix

| Question | Answered by | Independent? | Gap |
|----------|-------------|--------------|-----|
| Did the engine produce this state? | state hash + engine version | No (engine self-reports version) | Build hash not reproducible from source in-run |
| Is the state domain-valid? | `assertStateInvariants` | Yes | Not run on persisted reads |
| Is the score computed by policy X? | `SCORING_POLICY_HASH` + score JSON | Yes | Caller must verify recomputation |
| Are the artifacts intact? | archive root + checksums | Yes (`verifyRunArchive`) | Gate trusts caller's boolean |
| Did all models share seeds/rules? | V1 fairness evidence | Partial | Compares to `models[0]`, commitment only non-empty |
| Was the run excluded correctly? | rankability policy | Yes | Depends on correct `outcome` input |
| Was anything tampered with? | state hash + archive hash | Yes | Manifest↔archive not cross-checked |

**Recommendation:** make the gate a verifier, not a reader. Pass it roots and manifests; let it recompute. Where recomputation is expensive (full archive), accept a verifier callback and record the verifier build hash in evidence.

---

## 3. Measurement mechanics

`validity/performance.ts` provides:

* `measureBudget` / `measureBudgetAsync`: one warmup, one untimed call, then `samples` timed calls; reports the **median** capped by `checkBudget`.
* `measureProfile`: `warmupSamples`, then `samples` timed calls; reports p50/p95/max, summed CPU, and a single heap delta.
* `runPerformanceProfile`: scoring, phase commit, archive write/verify, manifest write, provider day.
* `comparePerformanceProfile`: p95 against `expectedP95Ms × 3`.

**Issues:**

1. **Shared store across samples** for `phase_commit`: DB grows, later samples pay more.
2. **Global caches warm** (`SYSTEM_SET_CACHE`, `OBSERVATION_BODY_CACHE`, catalog reads): later samples are cheaper for reasons unrelated to the code under test.
3. **Cold/warm catalog** is not separated; the 2s budget mixes file I/O and validation.
4. **No drift signal:** p50/p95 over a fixed workload cannot reveal that year 3 ticks are slower than year 1.
5. **Heap metric** is one `heapUsed` sample after the last iteration, not peak.
6. **Machine-specific tolerance:** a fixed 3× multiplier does not account for disk, CPU, or load.

---

## 4. A defensible measurement protocol

**Per sample isolation**

```ts
for (let i = 0; i < samples; i++) {
  const dir = await mkdtemp(join(tmpdir(), "farmbench-perf-"));
  const store = openRunStore(join(dir, "run.sqlite"));
  try {
    const started = performance.now();
    commitOnce(store);
    samplesMs.push(performance.now() - started);
  } finally {
    store.close();
    await rm(dir, { recursive: true, force: true });
  }
}
```

**Cold vs warm**

* `catalog_load`: report `coldMs` (fresh process or `{ fresh: true }`) and `warmMs` (memoized). Budget the warm path; publish both.

**Distribution shape**

```ts
interface PerformanceSample {
  readonly p50Ms: number;
  readonly p95Ms: number;
  readonly maxMs: number;
  readonly minMs?: number;
  readonly stdevMs?: number;
  readonly heapPeakBytes?: number;
  readonly histogram?: readonly { readonly bucketMs: number; readonly count: number }[];
}
```

**Long-run drift**

Measure the same phase repeatedly across simulated years and report `latency by yearIndex` (or tick bucket). A flat curve is a correctness property for a long-horizon benchmark.

**Machine-relative baseline**

Record `cpuModel`, `loadAvg`, `platform`, `bunVersion`, storage type in the profile; compare to a reference workload measured on the same machine rather than only an absolute millisecond table.

---

## 5. Data collection completeness

| Evidence | Retained | Issue |
|----------|----------|-------|
| Transcript rounds | 5,000/run (`runner/limits.ts:18`) | tail-biased within a run |
| Provider turns | 5,000/run (`persistence/run-store.ts:59`) | tail-biased; no head/sample |
| Inference requests | unbounded | never pruned |
| Day logs | unbounded | expected, but archive sizes grow |
| Telemetry/observer errors | per-day arrays | not in manifest/reports |
| Harness faults | `unknown[]` | untyped, uncapped, not persisted |
| Operator telemetry | per-session | not aggregated across attempts |
| Turns per request | request ids present | retries share request prefix, good |

**Recommendation:** record retention policy + sampling flags in the manifest, and surface degraded telemetry as a first-class warning so a silent store failure cannot masquerade as a clean run.

---

## 6. Grade impact

| Change | Current | Target | Why |
|--------|---------|--------|-----|
| Verify roots in gates | B (validity) | A | Truth, not self-consistency |
| Cross-link manifest/archive | B+ (persistence) | A | End-to-end tamper evidence |
| Isolated + drift-aware measurement | C+ | A− | Trustworthy p95 and scaling claims |
| Surface telemetry/faults | B+ (observability) | A− | Diagnosable degraded runs |
| Stratified evidence retention | B | A− | Long-run analyses stay valid |

These map to CP-05 (measurement), CP-06 (evidence), CP-10 (snapshot verification), CP-16 (taxonomy/telemetry), and CP-19 (wire parity benchmarks).
