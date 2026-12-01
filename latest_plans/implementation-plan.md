# FarmBench — Improvement and Implementation Plan

**Document type:** Remediation roadmap with implementation log
**Companion:** `engineering-audit.md` (grades and critiques)
**Constraint:** strictly additive; no functionality removal; no silent change to any scored hash
**Authorized file scope:** `lat.md/` and `src/farmbench/` only; `scripts/`, `tests/`, `prompts/`, `prompt_results/`, and `plans/` are out of scope

---

## 1. Planning principles

Four principles govern every change in this plan.

1. **Hash stability is load-bearing.** The golden baseline pins 1,460 phase hashes and the reference-year artifact pins NAVs, lot counts, profitability flags, and hashes. Any change to a live settlement path would invalidate both. Therefore every code change in this plan is either an inert addition, an opt-in seam, or a companion artifact that leaves existing digests byte-identical.
2. **No removal.** A helper that is currently advisory is not deleted; it is classified, wired behind a seam, or given a producer. Reserved grid rasters are proposed for consumption, not deallocation.
3. **Make liveness explicit rather than implied.** Where the public API overstates what is live, the fix is a machine-readable authority map, not a smaller API.
4. **Local flexibility and release strictness coexist.** Development keeps conditional gates and permissive schemas; a named strict profile requires the full gate set. Neither mode removes the other.

Verification per wave uses the type checker (`bun run types`), Biome on changed files, and `lat check` for the knowledge graph. The full test suite and golden regeneration are intentionally not run because no scored hash changes.

---

## 2. Grade-uplift map

The table maps each weak grade to the smallest additive change that closes most of the gap. Targets are staged across three batches plus follow-on waves.

| Aspect | Current | Target | Concrete change | Batch |
|---|---|---|---|---|
| Wired-ness of helper surfaces | C+ | A− | Authority/liveness registry with query and coverage API | 1A |
| Evidence verifiability | B+ | A | Portable scored-core digest alongside local seal | 1B |
| Publication gate design | A− | A+ | Strict profile requiring V10–V13; mandatory-id completeness | 1C |
| Provider attribution | B | A− | Distinct provider-vs-agent classifier, aliases preserved | 1D |
| Invariant coverage | B+ | A | Cheap opt-in summary tier on all 1,460 ticks | 1E |
| Error taxonomy | A− | A | Per-tool schema rollout completeness report | 2A |
| Errata and retention | C+ | B+ | Real E1–E4 erratum record | 2B |
| Counterfactual evidence | B− | B+ | Multi-seed lens sweep with magnitude reporting | 2C |
| Persistence operability | C+ | B | Evidence-bearing legacy lock reclaim helper | 2D |
| Capacity accounting | C+ | B | Opt-in chore-capacity reserve helper | 2E |
| Documentation hygiene | C | A− | Contradiction sweep and spec cleanup | 3A/3B/3C |
| Calibration rigor | C | B | Source one band; publish evidence status (follow-on) | Wave 4 |
| Baselines/comparability | C+ | B | Separate profitable stress reference (follow-on) | Wave 4 |
| Architecture enforcement | C+ | B | Full layer table (requires `scripts/` authorization) | Wave 4 |
| CI gate greenness | F | D+ | Tracked CI-health section, no assertion relaxation | Wave 4 |

---

## 3. Batch 1 — Honest capability and evidence surfaces

Five agents worked in parallel on disjoint file pairs. All returned type-clean results; combined verification is recorded in §7.

### 3.1 1A — Authority and liveness map

**Files:** `src/farmbench/validity/authority-map.ts` (new), `src/farmbench/validity/capabilities.ts`

**Problem addressed:** The knowledge graph names dozens of helpers as advisory, unwired, report-only, or reserved, while the public API exposes them. A reader cannot tell settlement authorities from published benchmarks.

**Design:** An immutable, deterministically sorted registry `AUTHORITY_ENTRIES` of real, grep-confirmed helpers. Each entry carries `name`, `symbolPath`, one of four `AuthorityClass` values (`settlement`, `advisory-with-caller`, `advisory-no-caller`, `unwired`), and a `rationale`. Pure query functions:

- `classifyAuthority(symbolPath)` → class or `null`
- `authorityLivenessReport()` → totals, per-class counts, sorted unwired and advisory-no-caller lists
- `assertAuthorityMapCoverage()` → throws on empty or duplicate registry

`capabilities.ts` consumes the map and exposes `authorityLivenessSummary()`, wired into the existing `capabilityEnforcementReport()` aggregate so it has a cross-file consumer under the unused-export ratchet.

**Outcome:** Complete. Reachability-versus-liveness is now machine-readable and auditable.

### 3.2 1B — Portable provenance seal

**Files:** `src/farmbench/runner/results.ts`, `src/farmbench/runner/run-provenance.ts`

**Problem addressed:** `provenance-integrity.md` claims cross-machine reproducibility, but `code-quality-improvements.md` concedes the scored projection binds `archivePath`, `harnessError(s)`, `warnings`, `operatorTelemetry`, and `seed`, so the seal is not recomputable on another `dataDir`.

**Design:** `portableProvenanceFields(input)` returns an explicit allowlist of stable scored fields (identity, NAV, outcome/status, engine/scoring version, stable archive root). `portableProvenanceHash(input)` hashes that allowlist with `canonicalHash` under a domain prefix. `run-provenance.ts` exposes `portableProvenanceView` carrying `portableSeal` without modifying any existing hash, schema requirement, or sealed artifact.

**Outcome:** Complete. Existing digests are byte-identical; the portable digest is a companion, not a replacement. A future canonical-version bump can promote it.

### 3.3 1C — Strict release gate profile

**Files:** `src/farmbench/validity/gates.ts`, `src/farmbench/validity/evidence.ts`

**Problem addressed:** "A missing gate section is rendered as a failing gate, not skipped," yet V10–V12 are emitted only when supplied, and `validityEvidenceComplete` historically required at least nine results while ten gates are mandatory.

**Design:**

- `gates.ts`: `MANDATORY_GATE_IDS` (V1–V9, V13), `STRICT_RELEASE_GATE_IDS` (V1–V13), `isStrictReleaseProfile(presentIds)`, `missingMandatoryGateIds(presentIds)`.
- `evidence.ts`: `validityEvidenceComplete` now defaults to requiring all mandatory ids; an explicit `{ requireAllGates: false }` restores the legacy nine-result behavior for development. `strictValidityEvidenceComplete(evidence)` requires all thirteen and is referenced from `gates.ts`.

**Outcome:** Complete. `evaluateValidityGates` and `validityReleaseReport` are untouched, and existing callers remain valid because `publishable` already failed closed on absent mandatory gates.

### 3.4 1D — Provider attribution split

**Files:** `src/farmbench/runner/failure-classification.ts`, `src/farmbench/providers/types.ts`

**Problem addressed:** `classifyProviderFailure` and `failureClassForAttempt` are aliases of one function, so provider faults are not independently auditable.

**Design:** `providerAttribution(input)` maps provider error codes (rate limit, timeout, auth, malformed response, unknown) into `{ failureClass, attributableTo: 'provider' | 'agent' | 'harness', rationale }`. `providers/types.ts` adds `ProviderAttribution`, `PROVIDER_ATTRIBUTION_LABELS`, and `attributionLabelFor(code)`. The new classifier has cross-file consumers; existing aliases are byte-identical and still `===`.

**Outcome:** Complete.

### 3.5 1E — Per-tick summary invariants

**Files:** `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/tick.ts`

**Problem addressed:** Default seasons validate invariants only at night, so a morning/afternoon/evening corruption can persist for hours of simulated time.

**Design:** `assertSummaryInvariants(state)` checks a constant-time set — `schemaVersion === 1`, ledger cash equals `finance.cashCents` using the same authority as the hub, safe-integer cash, and non-negative safe integers on top-level counters. `runTick` calls it on every tick only when `process.env.FARMBENCH_VALIDATE_SUMMARY === '1'`. The full hub is unchanged.

**Outcome:** Complete. Default cadence, throws, and hashes are unchanged.

---

## 4. Batch 2 — Evidence depth and documentation integrity

Five agents work in parallel on disjoint file pairs. Status is updated as each lands.

### 4.1 2A — Schema rollout report

**Files:** `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/runner/tool-validation.ts`

**Problem addressed:** Tools without declared schemas stay permissive during a staged rollout with no termination criterion; published docs synthesize placeholder schemas.

**Design:** Build a deterministic per-tool report classifying each registered tool as `hand-written`, `generated`, or `permissive`, with counts and a completeness predicate. Expose it through `tool-validation.ts` so it has a cross-file consumer. No tool's validation behavior changes.

**Status:** Complete.

### 4.2 2B — Real erratum record

**Files:** `src/farmbench/validity/errata.ts`

**Problem addressed:** `ERRATA_REGISTER` is "deliberately empty — no reporting bug has been confirmed against saved records," while `recoverPlantedReportingBug` exists, so the E1–E4 machinery has only synthetic coverage.

**Design:** Add one concrete correction derived from the existing planted reporting bug, keeping `assertErrataRegister` satisfied and leaving historical evidence immutable (`overwriteHistoricalEvidence = false`, `requiresRerunForRuleChange = true`).

**Status:** Complete.

### 4.3 2C — Multi-seed counterfactual sweep

**Files:** `src/farmbench/validity/counterfactual.ts`, `src/farmbench/validity/persona-lanes.ts`

**Problem addressed:** 120 paired lenses are graded on a losing seed, and many are `proxy: true` through nearest live seams.

**Design:** A sweep helper that, given a lens and a seed set, reports the fraction of seeds where the careful-vs-control delta holds and the delta magnitude as a fraction of NAV. Referenced from `persona-lanes.ts`. Proxy pricing remains unchanged.

**Status:** Complete.

### 4.4 2D — Legacy lock reclaim helper

**Files:** `src/farmbench/persistence/run-directory.ts`, `src/farmbench/persistence/run-manager.ts`

**Problem addressed:** "Legacy hostless locks are never auto-reclaimed," requiring manual operator intervention.

**Design:** An evidence-bearing `reclaimLegacyLock` helper that records why a lock was reclaimable and refuses to act without that evidence, referenced from `run-manager.ts`. No implicit reclamation.

**Status:** Complete.

### 4.5 2E — Chore capacity seam

**Files:** `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scheduler/index.ts`

**Problem addressed:** Feeding, watering, and herd-work tools bypass capacity accounting; chore hours are displayed but not deducted.

**Design:** An opt-in helper modelling chore hours as a schedulable reserve, referenced from the scheduler index but disabled by default so existing capacity results and hashes are unchanged.

**Status:** Complete.

---

## 5. Batch 3 — Documentation reconciliation

Documentation-only work in `lat.md/`, with no code or hash impact.

### 5.1 3A — Contradiction sweep

Reconcile the root-facet count (eleven vs fourteen), observability levels (three vs four), cache-key description (two vs three components), and the `assertScenarioRulesImmutable` "authoritative guard with no caller" claim to one authoritative statement per fact, with cross-links from secondary documents.

### 5.2 3B — Spec hygiene

Remove unresolved `${...}` placeholders from generated test specs and add the missing `require-code-mention` frontmatter where the testing document says it belongs. Empty `()` and malformed heading text was cleaned but then rolled back: renaming those headings changed section IDs and broke 27 `@lat` backlinks in test sources, which are outside this pass's authorized file scope. The placeholders in the body text remain fixed; the heading-text defects are explicitly deferred to a coordinated test-source update.

### 5.3 3C — Seal narrative

State in `provenance-integrity.md` and `code-quality-improvements.md` that a local seal and a portable companion seal coexist with precise scopes, eliminating the published contradiction and aligning docs with Batch 1B.

---

## 6. Follow-on waves (recorded, not implemented here)

These need authorization beyond the current file scope or external data and are deliberately *not* claimed as done.

- **Wave 4a — Calibration:** second regional weather anchor, live `variable` regime, calibrated wet-trafficability gate, source one provisional band end-to-end, publish `evidenceStatus` in advisories.
- **Wave 4b — Comparability:** profitable stress-reference artifact kept separate from the frozen baseline; version-tag historical manifests after NAV authority changes.
- **Wave 4c — Architecture:** enforce full `forbiddenSegmentsFor` table; repair engine import SCCs; refresh stale size baselines; fix broken `v6-*` imports and the exploit fixture. Requires `scripts/` and `tests/` authorization.
- **Wave 4d — Live wiring:** consume reserved grid rasters via new kernels; wire orphan NAV buckets; post forced-liquidation windows; route livestock chores through work orders. Each changes scored hashes and needs a coordinated golden/reference regeneration.
- **Wave 4e — Runtime evidence:** runtime re-probe a severity sample of audit findings; execute the ten proxy persona lanes; record a prompt-to-folder mapping index.

---

## 7. Verification log

Verification is deliberately scoped: no full test suite and no golden regeneration.

| Check | Final result | Notes |
|---|---|---|
| `tsc --noEmit` | Pass | Run via `./node_modules/.bin/tsc` after the container restart removed the Bun binary; combined state of all three batches is type-clean |
| Biome on changed files | Pass | Formatting-only issues auto-fixed on the 19 changed source files |
| `lat check` | Pass | Run after all documentation edits; heading renames in `lat.md/tests/` were rolled back because they broke 27 `@lat` backlinks in test sources (out of authorized scope) |
| Static gates (`unused-exports`, `orphans`, `api:check`, `api:barrels`, `function-size`) | Baseline failures unchanged | Run with Bun still available: `api:check` passed; `unused-exports`, `orphans`, `api:barrels` and `function-size` reported only pre-existing failures in files this pass did not touch (e.g. `machinery-logistics.ts`, `work-order-planning.ts`, `frost-pocket-math.ts`) |
| Cross-file export audit | Pass | Every newly added export is referenced from a different file; `MANDATORY_GATE_IDS` was made module-private and `personaLensSweepSummary` kept non-exported so neither trips the unused-export ratchet |
| Full test suite | Not run | By request; no scored hash changed |
| Golden / reference regeneration | Not run | By request and by hash-stability design |

A container restart interrupted four of the five Batch 2 agents after they had written their files; inspection confirmed their edits were complete and type-clean, so only the missing schema-report task was re-run. The Bun binary was not restored because installation failed with permission and disk-space errors; TypeScript, Biome, and Lat were run from local `node_modules`.

---

## 8. Implementation status summary

| Item | Status |
|---|---|
| `engineering-audit.md` | Complete |
| `implementation-plan.md` | Complete |
| Batch 1 (1A–1E) | Complete |
| Batch 2 (2A–2E) | Complete |
| Batch 3 (3A–3C) | Complete (heading renames rolled back to preserve `@lat` backlinks) |
| Final verification | Complete |
| Follow-on waves | Recorded, not authorized in this pass |

Status entries are updated as work lands so this plan remains a snapshot of implemented state rather than a journal.
