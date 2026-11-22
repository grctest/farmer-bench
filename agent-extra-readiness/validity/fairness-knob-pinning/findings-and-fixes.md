# Findings and fixes — fairness-knob-pinning farmer

Severity-ranked. Every finding cites either a live-caller chain (from a retrying scan of all 1036 `.ts` files under `src/`, `scripts/`, `tests/`) or an observed `--seed 1` / public-surface probe. Fix locations are file/symbol exact.

## F1 — CRITICAL: unset (null/empty) knobs satisfy the fairness gate

**Observation (probe).** `bun fairness-probe.ts` on two otherwise-identical V1 models with `inspectionProbability`, `stance`, `difficulty`, `observability`, `perturbation` all `null`:

```
ALL_NULL_V1 {"id":"V1","pass":true,"evidence":"2 models share the committed seed set,
  start state, prompt, rules, tools, settings and run knobs (inspection, stance,
  difficulty, observability, perturbation)"}
ASSERT_NULL_KNOBS NO_THROW
```

**Live-caller chain.** `scripts/validity-gates.ts:105,175,293` → `validityReleaseReport` (`validity/gates.ts:238-246`) → `evaluateValidityGates` (`gates.ts:182-235`) → `evaluateFairness` (`gates.ts:249-290`; equality-only checks at 257-270, pass at 279-283). The twin `assertFairnessSettings` (`validity/disclosure.ts:122-150`) repeats the equality-only check and has **zero callers anywhere**.

**Why it matters.** The interface comment at `gates.ts:36-40` says "Null means the knob was unset" and the gate's success string claims the knobs were compared. A bundle that pins nothing publishes as "Deterministic fairness". `tests/unit/validity/validity-gates.test.ts:11-29` even uses `stance:null` in its "every run knob pinned" fixture.

**Fix.**
- `src/farmbench/validity/gates.ts#evaluateFairness`: before the mismatch filter, validate each knob — hashes non-empty strings, `inspectionProbability` finite in `[0,1]`, `stance`/`difficulty`/`observability`/`perturbation` members of their closed vocabularies from `runner/stance.ts`, `runner/difficulty.ts`, `runner/observability.ts`, `runner/perturbation.ts`. Return `pass:false` with `unpinned knobs: …` when any value is unset.
- `src/farmbench/validity/disclosure.ts#assertFairnessSettings`: apply the same predicate and throw on unset knobs.
- `tests/unit/validity/validity-gates.test.ts`: set a non-null `stance` in `v1Model`, add a regression test asserting all-null knobs fail V1.

## F2 — CRITICAL: fairness evidence is never derived from a live run

**Observation (probe).** `collectAutomatedValidityEvidence()` → `AUTO_SECTIONS v6,v7,v9` and `AUTO_V1_PRESENT false`. A full `--seed 1` season (`bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` → 1460 ticks, `navCents: 18909506`) produces `finalHash`/`navCents`/`score`, with no fairness section (`scripted.ts#ScriptedRunResult:43-49`; `season/reports.ts#collectSeasonEvidence:268-289`).

**Live-caller chain.** `scripts/validity-gates.ts:174,287` → `validity/evidence.ts#collectAutomatedValidityEvidence` (104-137, "externally-derived V1–V5/V8 sections remain opt-in") → `buildValidityEvidence` (48-77) — builds V1 only from operator-supplied JSON. A source scan shows `startStateHash`, `promptHash`, `toolsHash`, `settingsHash` occur **only** in `validity/gates.ts` and `validity/disclosure.ts` (type/comparison sites); no producer in `src/` or `scripts/`. `rulesHash` has a producer at `season/attempt.ts:289` (`canonicalHash(input.runConfig ?? {})`) but it feeds `ResultProvenance`, not fairness evidence.

**Why it matters.** This is the "advisory record" seam: types and a gate exist, but no action in the agent's loop can generate V1. `lat.md/design-decisions.md#Evidence over claims` requires collected artifacts; V1 is asserted prose-in-JSON.

**Fix.** Add `collectFairnessEvidence(provenance: ResultProvenance, committedSeedSetHash: string): FairnessModelEvidence` in `src/farmbench/validity/evidence.ts`, deriving: `startStateHash` from `engine/facade.ts#stateHash` of the opening state, `promptHash` from `providers/prompt.ts#PROMPT_TEMPLATE_HASH` plus canonicalized prompt body, `toolsHash` from `tools/registry.ts#exportToolSchemas`/`#TOOL_SCHEMA_VERSION`, `settingsHash` from `runner/results.ts#canonicalModelSettingsJson`, and the knob values from `season/attempt.ts#buildAttemptProvenance`. Call it from `collectAutomatedValidityEvidence` and from `season/reports.ts#collectSeasonEvidence` so reports carry V1.

## F3 — HIGH: seed commitment is trusted, not recomputed, on the public release path

**Observation (probe).** `bun probe-verifier.ts` with a consistent-but-fabricated commitment `"COMMITTED"`:

```
NO_VERIFIER true | MATCHING_VERIFIER true | MISMATCH_VERIFIER false | RELEASE_PATH true
```

Only when a caller explicitly supplies a mismatching verifier does V1 fail. The CLI probe `bun scripts/validity-gates.ts evidence-full.json --pretty` publishes with `V1:true` and exit 0 without any recomputation.

**Live-caller chain.** `scripts/validity-gates.ts:105,175,293` → `validityReleaseReport` (`gates.ts:238-246`, calls `evaluateValidityGates(evidence)` with no verifiers) → `evaluateValidityGates` (`gates.ts:182-194`), where `commitmentVerified = expectedSeedSetHash === undefined || …` (`gates.ts:271-278`) treats a missing verifier as success. `ValidityVerifiers` (`gates.ts:89-97`) is referenced only inside `gates.ts` and unit tests, and is **not exported** by `src/farmbench/public/ops-validity.ts:16-46`, so public consumers cannot inject one. `lat.md/validity.md#Independent verifiers` says a missing verifier result fails closed; the code fails closed only for a supplied verifier returning `null`.

**Fix.**
- `src/farmbench/validity/gates.ts#validityReleaseReport`: accept `verifiers: ValidityVerifiers`; if `recomputeCommittedSeedSetHash` is absent, force V1 to fail (do not default to `{}`).
- `src/farmbench/public/ops-validity.ts`: export `ValidityVerifiers`.
- `scripts/validity-gates.ts#main/#runSelfCheck/#runCollection`: pass a verifier built from `season/manager.ts#commitSeasonSeedSet` and `engine/season-seed.ts#verifySeasonSeed`.
- Update `tests/unit/validity/validity-gates.test.ts#V1: independent commitment recomputation…` to assert the no-verifier-with-bad-commitment case fails.

## F4 — HIGH: observation-changing catalog, scoring, engine and calibration knobs have no fairness field

**Observation (probe).** The seed-1 knob inventory (stage 2) shows prices come from the hashed catalog (`catalog/loader.ts#hashCatalogBundle`) and calibration bands change modeled economics (`validity/calibration.ts#evaluateCalibrationBands`, `#CALIBRATION_DEVIATION_REVIEWS`). `FairnessModelEvidence` (`gates.ts:41-54`) has no field for any of them; its `startStateHash` is not the catalog hash and has no producer.

**Live-caller chain.** `season/attempt.ts#buildAttemptProvenance:270-320` → `runner/results.ts#buildResultProvenance:534-560` records `catalogHash`, `scoringHash`, `engineBuildHash`, `rulesetId`, `livestockDetail`, `spatialCellM`, `horizonDays` — but no code path converts these to `FairnessModelEvidence`. V8 calibration evidence is collected separately (`evidence.ts#parseCalibrationEvidence`, `scripts/validity-gates.ts#runCollection`) and is optional.

**Fix.** Extend `FairnessModelEvidence` and `FairnessSettingsInput` with `catalogHash`, `scoringHash`, `engineBuildHash`, `toolSchemaVersion`, `promptTemplateHash`, `horizonDays`, `provider`, `calibrationRevision`; compare them in both `evaluateFairness` and `assertFairnessSettings`; populate them from `buildAttemptProvenance` in the F2 collector.

## F5 — MEDIUM: documented fairness/disclosure helpers are dead or test-only

**Live-caller chain (scanner).**
- `validity/disclosure.ts#assertFairnessSettings` — definition only, **no callers at all**.
- `validity/disclosure.ts#buildSeedDisclosure`, `#assertSeedDisclosure`, `#promptParityGate` — callers only in `tests/unit/validity/scoring-validity.test.ts:302-323`.
- `validity/evidence.ts#validityEvidenceComplete`, `#missingEvidenceSections` — re-exported by `public/ops-validity.ts:12,14`, **no callers**; the CLI duplicates the missing-section logic inline at `scripts/validity-gates.ts:298-300`.

`lat.md/validity-evidence.md#Capabilities and disclosure` and `#Automated evidence assembly` advertise all of these as active. A published helper with no caller is a finding per the audit prompt.

**Fix.** Call `assertFairnessSettings` inside the F2 collector; call `assertSeedDisclosure` and `promptParityGate` at season closure (`season/reports.ts#writeSeasonReport` / `season/manager.ts#assertSeasonCloseable`); replace the inline CLI list with `missingEvidenceSections`; either use `validityEvidenceComplete` in `scripts/validity-gates.ts` or remove it and its doc claim.

## F6 — MEDIUM: the agent cannot observe the knobs it is supposed to be pinned under

**Observation (probe).** `--seed 1` `get_observation` → `OBS_KEYS` = `yearIndex,day,phase,tick,date,cashCents,opportunities,domains,capacity,allowExternalLabor,crewHired,crewHint,fieldCount,workOrderCount,noticeCount,notices,workOrderIds,cashFlow,pendingInputs,finance,fields,herds,reputation,marketReport,contractor,readiness,tax,workOrders,alerts,deadlines,activity,rumours`; `OBS_OBSERVABILITY null`; no seed/difficulty/stance/perturbation/inspection fields. 390 tools are available in morning, but none discloses fairness state (`get_run_config` exists at `tools/registry/foundation.ts:135` yet is not surfaced in opportunities).

**Fix.** Add a bounded `runKnobs` view to `src/farmbench/engine/observe.ts#buildObservation` carrying only non-secret provenance values; surface `get_run_config` through `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`; document it in the prompt cheat-sheet at `src/farmbench/providers/prompt.ts#buildDayPrompt`.

## What works (no fix)

- Dropping any V1–V9 section fails closed with a failing gate, not a warning — observed through both the public barrel (`DROP_* publishable=false`) and the CLI (`evidence-no-v1.json` → exit 1, `"required evidence was not supplied"`). Chain: `evaluateValidityGates` (`gates.ts:186-234`) → `missing()` (`gates.ts:482-485`) → `validityReleaseReport` (`gates.ts:243`).
- The seed-1 season loop genuinely mutates and settles state: 1460 ticks, finite NAV, stable final hash, and a clock advancing `{day:1,ticks:0}` → `{day:2,ticks:4}` through `createSession`/`invokeTool`.
- Archive evidence is live (`collectArchiveEvidence` called from `season/reports.ts:231`), so V3 — unlike V1 — is backed by a real artifact path.
