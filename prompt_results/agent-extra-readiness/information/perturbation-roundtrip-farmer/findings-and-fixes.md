# Findings and fixes — perturbation round-trip farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain **or** a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). The audit lens is narrow: does a renamed/label-perturbed call round-trip to the same canonical mutation, observably and correctly?

---

## F1 — Critical: the public `run --perturbation` probe never exercises translation, so it cannot detect a round-trip defect

**File/symbol:** `src/farmbench/cli/commands/run.ts#runRunCommand:110-112,158-159,212-227` resolves `--perturbation` and routes the default `noop_loop` driver to `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears:36-102`, whose loop (92–102) invokes only `end_phase`/`end_day` with empty args. Perturbation is applied only as a label via `#applyRunProvenanceToState` (`src/farmbench/runner/run-provenance.ts:99-118`, called at `dispatcher-scripted.ts:60-77`), which writes `state.runConfig.perturbationProfile`.

**Live-caller chain for the only translation path:** `src/farmbench/providers/session.ts#runProviderDay:313` → `translatePerturbedCall` (805–807) → `invokeBatch` (821) → `invokeTool`. `runProviderDay` is reached only through `--driver ai`/`farmbench season` with a model provider (`run.ts:117-145` → `season/cli.ts`). The deterministic drivers never build a perturbed prompt (`buildDayPrompt`, `prompt.ts:295`) and never translate a call.

**`--seed 1` probe:** four runs differ only in `finalHash`/label — plain `718082a3…`, baseline `8ef4a986…`, renamed `b6c45d43…`, reworded `75ea58d9…` — all with `steps: 1460` and `navCents: 21175513`. The hash delta tracks *every* label, including `reworded` and baseline, proving it is the provenance field, not a translated mutation. `get_field_status`/`get_work_orders`/`get_observation` are not exposed after a `run`, so the persona's required comparison cannot be performed.

**Impact:** the exact defect the audit is meant to catch ("a translated call silently changes the compared run") is invisible on the public surface an agent is told to use. The feature is unverifiable without invoking a live provider, which operators are told not to do.

**Fix:** (1) add a provider-free driver (e.g. `run --driver perturbation_roundtrip`) that builds a day prompt with `buildDayPrompt(session, …, {perturbation})`, emits scripted renamed calls, translates them with `translatePerturbedCall`, and invokes via `invokeTool`/`invokeBatch`; (2) emit `get_field_status`, `get_work_orders`, `get_observation` snapshots for both profiles in the result; (3) compare a canonical-state projection that excludes `runConfig.perturbationProfile` and exit nonzero on divergence.

---

## F2 — High: no verifier recomputes or compares canonical roots across perturbation profiles, and the release path passes no verifiers

**File/symbol:** `src/farmbench/validity/gates.ts#ValidityVerifiers:90-97` exposes only `recomputeCommittedSeedSetHash` and `verifyArchive` — there is no cross-profile canonical-state comparator. `#evaluateValidityGates:182-206` forwards them to V1/V3 (193/206); `#validityReleaseReport:238-246` calls `evaluateValidityGates(evidence)` at 241 with no verifiers.

**Live-caller chain:** `validityReleaseReport` ← `src/farmbench/validity/evidence.ts:81` (`validityEvidenceComplete`) and `:89` (`missingEvidenceSections`); `scripts/validity-gates.ts:105` (file mode), `:175` (`--self-check`), `:293` (`--collect`). None constructs a `ValidityVerifiers`. Grep for `cross.?profile`, `baseline.*renamed`, `compare.*perturbation` across `src/` returns no comparison. `src/farmbench/providers/session.ts#compareToolSchemaParity:1001` (tests only) and `#comparePromptParity:1063` (production caller `validity/disclosure.ts:93`) compare adapters/prompts, not perturbation profiles.

**`--seed 1` probe:** static live-caller trace — all five `validityReleaseReport(...)` call sites use arity 1; a self-attested baseline/renamed claim would pass V1/V3 unverified, exactly as in `agent-extra-readiness/validity/publication-gate/findings-and-fixes.md#F1`.

**Impact:** `lat.md/validity.md#Independent verifiers:41-45` ("a missing verifier result fails closed") does not hold, and the narrower guarantee "fail closed on a canonical mismatch between profiles" is not implemented at all. A silently mis-translated renamed run can be published.

**Fix:** (1) add `verifyCrossProfileRoundTrip?: (baselineRoot: string, perturbedRoot: string) => boolean` to `ValidityVerifiers` and a gate that fails closed when it is absent/false; (2) change `validityReleaseReport(evidence, verifiers: ValidityVerifiers = {})` and forward to `evaluateValidityGates(evidence, verifiers)`; (3) wire real verifiers at all five callers, sourcing the root pair from the stage-5 driver.

---

## F3 — Medium: `perturbedToolList` is a published helper with no production caller

**File/symbol:** `src/farmbench/runner/perturbation.ts#perturbedToolList:136-141`. Grep across `src/` finds only its own definition; its only other reference is `tests/unit/runner/agent-surface.test.ts:228`. The prompt tool list is actually built by `src/farmbench/providers/prompt.ts#visibleToolNames:166-177` (canonical names) and rewritten by the regex in `applyPromptPerturbation` (`perturbation.ts:209-218`); native schemas are renamed separately via `perturbedToolName` at `prompt.ts:484` inside `#providerToolsForSession:470-490`.

**Live-caller chain (what is actually live):** `runProviderDay` → `buildDayPrompt` → `visibleToolNames` + `applyPromptPerturbation`→`perturbedToolName`; and `runProviderDay:481` → `providerToolsForSession` → `perturbedToolName`. Neither path calls `perturbedToolList`.

**`--seed 1` probe:** calling `perturbedToolList(['a','b'],'renamed')` directly returns `['a_v2','b_v2']`; across all 403 registry tools, rename round-trip failures = 0, alias collisions = 0, canonical names ending `_v2` = `[]`. So the helper is correct but dead; two independent rename paths exist with no shared source of truth.

**Impact:** a published function with no caller (the exact class of defect the prompt flags). Future edits to the rename map in `perturbedToolList` would not affect production, and vice versa.

**Fix:** route both `visibleToolNames` output and `providerToolsForSession` naming through `perturbedToolList` (single source of truth), or delete the helper and its test assertion if the regex + schema paths remain authoritative.

---

## F4 — Medium: the `units` label profile renders areas under the unchanged `acres` key, silently mis-scaling a canonical call

**File/symbol:** `src/farmbench/runner/perturbation.ts#displayAreaFields:264-281` with `#AREA_KEYS:250-261` converts area *values* to hectares but keeps the original key; `#translateMetricAreas:150-163` (called by `#translatePerturbedCall:177-179`) recognizes only `area_hectares`/`areaHectares`. Prompt hint at `perturbation.ts:232` instructs the model to submit `area_hectares`.

**Live-caller chain:** `runProviderDay` → `buildDayPrompt` → `JSON.stringify(displayAreaFields(view, perturbation))` (`prompt.ts:265`); raw calls → `translatePerturbedCall` (`session.ts:805-807`) → `invokeBatch`. A model that copies the displayed `acres` key into a call bypasses back-translation.

**`--seed 1` probe:** `displayAreaFields({acres:100},'units') → {acres:40.469}`; `translatePerturbedCall({area_hectares:40.469},'units') → {acres:100.001}`; `translatePerturbedCall({acres:40.469},'units') → {acres:40.469}` (unchanged — should be 100). This is a translated call targeting the wrong field and changing canonical state.

**Impact:** under a label perturbation, a natural agent action mutates ~40 acres instead of 100, and no verifier (F2) detects it. Rounding also drifts 100 → 40.469 → 100.001.

**Fix:** emit hectare values under `area_hectares` in `displayAreaFields` (or both keys), convert displayed `acres`-style keys under `units` in `translateMetricAreas`, and use an exact inverse conversion to remove the 0.001 drift.

---

## F5 — Low: `ValidityVerifiers` is not exported on the public ops barrel

**File/symbol:** `src/farmbench/validity/gates.ts#ValidityVerifiers:90-97` vs `src/farmbench/public/ops-validity.ts:1-46`, which re-exports evidence/result types and `evaluateValidityGates`/`validityReleaseReport` but omits the verifier type.

**Live-caller chain:** `src/farmbench/index.ts` / `ops-surface.ts` → `public/ops-validity.ts` → internal gates; no verifier type crosses the barrel.

**Fix:** add `ValidityVerifiers` to the `export type { … } from '../validity/gates.ts'` block at `ops-validity.ts:27-42` and regenerate `src/farmbench/api-manifest.json` with `bun run api:manifest`. (Same class as publication-gate audit F4.)

---

## F6 — Low: rename translation is positional-suffix based, not registry-bound

**File/symbol:** `src/farmbench/runner/perturbation.ts#canonicalToolName:120-133` strips any trailing `_v2`; `#perturbedToolName:109-117` appends it. There is no registry check that an alias maps to a known tool before stripping.

**Live-caller chain:** `translatePerturbedCall:185` → `canonicalToolName`; `providerToolsForSession` (prompt.ts:484) → `perturbedToolName`.

**`--seed 1` probe:** 403 tools, 0 canonical names ending `_v2`, 0 alias collisions — safe today, but a future tool named `*_v2` would be mis-translated.

**Fix:** build the alias map from `TOOL_REGISTRY` at startup, reject collisions and `_v2`-suffixed canonical names in `assertStateInvariants` or a registry invariant, and have translation look up aliases rather than slicing a suffix.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `run --perturbation` is label-only; the mandated baseline-vs-renamed probe never translates a call |
| F2 | High | No cross-profile root verifier; `validityReleaseReport` never receives verifiers |
| F3 | Medium | `perturbedToolList` published helper has no production caller |
| F4 | Medium | `units` label keeps `acres` key; a displayed-key call is silently mis-scaled |
| F5 | Low | `ValidityVerifiers` absent from public ops barrel |
| F6 | Low | Suffix-strip rename not registry-bound (latent collision risk) |
