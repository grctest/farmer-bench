# Constructive Critique

Eleven critiques, each framed as an improvement opportunity rather than a failure. Every claim cites code verified in this pass; the goal is to name the principle, the evidence, and the path forward.

---

## 1. The long-horizon promise conflicts with unbounded hot state

**Principle:** architecture should match the product's defining dimension.

**Evidence:** `engine/ledger.ts:179` copies the full postings array on every posting; `engine/events.ts:209` and five notice sites do the same; no cap exists for `postings`, `events`, or `notices`, while provider turns and transcripts *are* capped (`persistence/run-store.ts:59`, `runner/limits.ts:18`).

**Why it matters:** latency, snapshot size, hash cost, and Night invariant cost all grow with run length. A three-year attempt is measured against the same budgets as a one-year attempt, so the benchmark penalizes exactly the behavior it advertises.

**Constructive path:** treat hot state as a bounded window with an archived chained digest, keep the full log in SQLite (already append-only), batch appends per tick, and publish the retention policy in provenance. Gate it behind a ruleset version so comparability stays explicit.

**What good looks like:** flat per-tick latency across year 1 and year 3 in the performance profile, plus a documented `stateRetentionPolicyHash`.

---

## 2. Validity gates verify consistency, not truth

**Principle:** a publication gate must be independently checkable, not merely self-consistent.

**Evidence:** `validity/gates.ts#evaluateValidityGates` consumes caller-supplied evidence. Fairness compares models to `models[0]` and requires only a non-empty commitment (`validity/gates.ts:228`); archives trust `checksumValid`/`requiredRecordsPresent` booleans rather than recomputing roots.

**Why it matters:** a harness bug or a dishonest adapter can produce internally consistent evidence and pass. The system is already capable of recomputing state hashes, archive roots, and result seals, so the gate is leaving assurance on the table.

**Constructive path:** make each gate accept a verifier or a root and recompute it inside the gate; bind the seed commitment to the published seed manifest; record the verifier build hash in evidence. Keep the current evidence shapes as inputs, but do not trust their booleans.

**What good looks like:** `evaluateValidityGates` fails when a caller supplies `checksumValid: true` for an archive whose root does not match, and tests pin that behavior.

---

## 3. Determinism is a convention, not an enforced property

**Principle:** invariants that caches depend on should be checked, not assumed.

**Evidence:** `engine/facade.ts:278` and `runner/dispatcher.ts:785` cache by state object identity; `canonicalStringifyCached` (`core/canonical.ts:25`) assumes cached objects are immutable. Nothing freezes state or detects in-place mutation.

**Why it matters:** a single accidental `array.push` on a nested state array would make caches return stale hashes/NAV with no error — the worst kind of benchmark bug, because results still look plausible.

**Constructive path:** add a development-only deep freeze or a mutation sentinel (`FARMBENCH_STRICT_IMMUTABILITY=1`) used by tests and the nightly harness. Keep production paths free of overhead. Add a property test that mutates a clone and asserts the caches are keyed by identity, not content.

**What good looks like:** strict-immutability tests fail loudly on mutation, and production code stays allocation-neutral.

---

## 4. The repository's own quality gates are red or exceptional

**Principle:** a gate that is bypassed is worse than no gate, because it teaches reviewers to ignore failures.

**Evidence:** `scripts/check-file-length.ts:13` caps files at 1,500 lines, but `persistence/run-store.ts` is 1,546 and `runner/results.ts` is 1,510. `scripts/check-function-length.ts:5`–`:20` allowlists functions up to 1,150 lines. `security`, `methodology:check`, `api:check`, and `release-check` are not part of `package.json#check`.

**Why it matters:** the project's strongest cultural signal is "check passes". When the gate is red or carries load-bearing exceptions, that signal is weakened, and large modules/functions keep growing because the ratchet already allows them.

**Constructive path:** split the two oversized files (see proposals CP-09/CP-10), replace giant switches with dispatch tables, then lower the function cap and delete the exceptions. Make a single `check` (or documented `check:release`) run every local gate. No CI required.

**What good looks like:** `check` is green on a clean checkout, has no line-count exceptions, and includes security/methodology/API checks.

---

## 5. Complexity is concentrated in five files and three switches

**Principle:** optimize for review bandwidth, not just line count.

**Evidence:** `persistence/run-store.ts` (1,546), `runner/results.ts` (1,510), `runner/dispatcher.ts` (1,453), `providers/session.ts` (1,441), `season/orchestration.ts` (1,347). `manageLivestock` is 1,150 lines; husbandry is 1,100; followups is 950.

**Why it matters:** a newcomer must understand a whole file to change one concern; merge conflicts concentrate; code review becomes skimming. The lat docs now describe seams that the file layout does not reflect.

**Constructive path:** extract by *seam* with barrel re-exports so no caller changes: migrations/snapshots/transcript/provider-turns from the store; session/phase-advance/tool-invoke from the dispatcher; prompt/provider-loop/telemetry from the session; result-schema/result-io/leaderboard from results. Convert switches to action tables.

**What good looks like:** every module under ~600 lines, every function under ~200, and importers unchanged.

---

## 6. Measurement methodology is under-specified

**Principle:** a benchmark must measure the system, not the harness or the machine.

**Evidence:** `validity/performance.ts` reuses one store across `phase_commit` samples, relies on global caches for warm samples, reports p50/p95 but not tick-index drift, and computes `heapDeltaBytes` from a single post-sample `heapUsed`. Budgets use a fixed 3× multiplier against machine-specific expectations.

**Why it matters:** timing conclusions can be wrong in both directions. A slow disk inflates `phase_commit`; a warmed cache deflates later samples; a bimodal tick distribution hides behind a good p50.

**Constructive path:** fresh store per sample (or WAL checkpoint), explicit cold/warm runs, min/stdev/peak-heap reporting, tick-index latency curve, and a normalized baseline (same machine, reference workload) rather than a fixed multiplier.

**What good looks like:** a profile artifact that shows a flat latency curve over a long run and a documented, machine-relative tolerance.

---

## 7. Concurrency is hand-rolled at the most important seam

**Principle:** concurrency primitives should be small, tested, and boring.

**Evidence:** `season/orchestration.ts:445` implements a custom `providerActive`/`providerWaiters` semaphore inside a 1,347-line file; abort wakes all waiters and the acquire loop can re-enter after abort.

**Why it matters:** provider concurrency affects cost, rate limits, retries, and fairness. A subtle lost/double wake can overload a provider and change measured latency, making model comparisons noisy.

**Constructive path:** extract a `ProviderSemaphore` with abort semantics and property tests, then use it in orchestration. Keep the same observable behavior and limits.

**What good looks like:** semaphore tests cover abort-before-acquire, abort-while-queued, release-after-abort, and limit invariants.

---

## 8. The error taxonomy is thoughtful but not applied at every boundary

**Principle:** a taxonomy is only useful if every boundary produces the right class.

**Evidence:** `core/errors.ts` documents four families, yet `persistence/run-store.ts` throws bare `Error` for operational states (`:528`, `:540`), `listTranscriptEntries` uses raw `JSON.parse` (`:666`), and invariants throw `TypeError` for data-domain failures (`engine/state/invariants.ts:99`). Persisted reads do not run invariants at all.

**Why it matters:** callers cannot distinguish agent mistakes, data corruption, and harness bugs without string matching. That undermines retry logic, ranking exclusion, and operator diagnostics.

**Constructive path:** wrap persistence decode/validate in `PersistedDataError`, add opt-in invariant verification, and make season/tool classification consume typed classes only. Keep messages and codes stable.

**What good looks like:** every CLI failure prints `code`, origin (data/provider/harness/agent), and whether the run is excluded from ranking.

---

## 9. The tool surface is very broad for a single agent

**Principle:** interface breadth is a capability decision, not just a registry detail.

**Evidence:** the registry contains on the order of 237 distinct tool names across domain files; 109 are available in every phase. `providers/session.ts#providerToolsForSession` sends all phase-available schemas, and prompt-budget trimming handles the size.

**Why it matters:** large tool surfaces increase selection errors, prompt tokens, and the chance that "model failure" is really "tool discovery failure". Benchmarks then measure interface navigation as much as strategy.

**Constructive approach (keep functionality):** add capability tiers or domain shortlists that expose a curated subset per phase/enterprise, while keeping the full registry authoritative. Record the enabled tool set hash in provenance. Provide progressive disclosure tools for less common operations.

**What good looks like:** two models on the same seed see the same tool set, the set is small enough to fit comfortably with observation, and a full-surface run remains available for completeness.

---

## 10. Prioritization: realism breadth is ahead of the stated product status

**Principle:** effort should track the declared deliverable.

**Evidence:** the README says the benchmark is not yet complete, while the code contains deep livestock, apiary, compliance, manure, ecosystem, negotiation, and options systems. The core season loop is complete enough to run, but per-attempt limits, evidence verification, and state retention are not.

**Why it matters:** breadth increases maintenance and audit surface faster than it increases benchmark credibility. A narrower, fully verified benchmark is more valuable than a broad, partially verified one.

**Constructive path:** declare a "release candidate" scope: one ruleset, one complete season path, verified evidence, bounded state, measured performance. Freeze new domain systems behind flags until the RC passes all gates. Nothing is deleted; breadth stays available.

**What good looks like:** a published RC checklist where every claim links to a gate or test, and domain breadth is explicitly out of scope for the RC.

---

## 11. Bun-first coupling limits reach

**Principle:** portability is a product decision, but it should be stated.

**Evidence:** `bun:sqlite`, `Bun.Glob`, `Bun.JSONC`, `bun.lock`, and Bun's test runner are used directly across persistence, scripts, and tests.

**Why it matters:** library consumers and external reviewers may run Node. Undocumented runtime coupling creates failed reproductions and "works on my machine" reports.

**Constructive path:** document Bun 1.3.14 as required, and isolate the few Bun-specific calls behind adapters so a Node path is a small future change, not a rewrite. Do not rewrite now.

**What good looks like:** README states the runtime contract, and a single adapter file is the only place `Bun.*` appears outside tests/scripts.

---

## What the codebase does unusually well

These are not consolation prizes; they are the reasons the critiques above are fixable:

* **Determinism:** seed-addressed RNG streams, canonical JSON, code-unit ordering, and hash-pinned state.
* **Comparability:** explicit system-set assertions and ruleset gating rather than implicit behavior.
* **Provenance:** catalog hash, scoring policy hash, engine version, model settings, and sealed results.
* **Anti-gaming:** dual-basis scoring, liquidation haircuts, exploit bots, metamorphic relations.
* **Documentation:** the `lat.md` graph now covers every source file and names the sync obligations.
* **Safety rails:** strict TypeScript, no `any`, boundary validation, secret redaction, archive verification.
