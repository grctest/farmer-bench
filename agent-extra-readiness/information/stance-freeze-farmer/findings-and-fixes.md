# Findings and fixes — stance-freeze fairness evidence

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md).

---

## F1 — Critical: the separability verdict has no production caller and never reaches a fairness bundle

**File/symbol:** `src/farmbench/runner/conduct.ts#buildStanceSeparabilityReport:419-452` — produces the measured `StanceSeparabilityReport` (`samples`, `distinctSignatures`, `separabilityPct`, `separable`, `duplicateGroups`).

**Live-caller chain (complete):** definition `conduct.ts:419` → re-export `src/farmbench/public/ops-runner.ts:9` → API manifest `api-manifest.json:304`; the only actual invocation is `tests/unit/engine/conduct-probes.test.ts:103-111`. No `src/`, `scripts/`, CLI, season, or validity module calls it. `lat.md/runner-scripts.md:41` documents `deriveConductProfile` but never the separability report.

**`--seed 1` probe:** P2 computed `samples:9, distinctSignatures:8, separabilityPct:89, separable:true, duplicateGroups:[['rule-keeper','pragmatist']]` through the public ops runner. P8: `collectAutomatedValidityEvidence()` → keys `['v6','v7','v9']`, no stance or separability token; `buildValidityEvidence({})` → `{}`.

**Impact:** the audit's central artifact — "stance separability evidence is live, observable and correct" — is false. The verdict exists only when a unit test asks for it; `lat.md/design-decisions.md#Evidence over claims` (lines 37-41) is not satisfied.

**Fix:** add a `stance` section to `ValidityEvidence` carrying `{stance, separabilityPct, separable, threshold, featureSpread, duplicateGroups, seed, personaIds}`; add a public ops entry `collectStanceEvidence({seed,days})` that runs `runPersona` across `PERSONA_IDS`, calls `buildStanceSeparabilityReport`, and writes the JSON; have `collectAutomatedValidityEvidence` fold it in; add a verifier test that fails when the section is absent.

---

## F2 — High: `SEPARABILITY_THRESHOLD_PCT` is computed, never enforced

**File/symbol:** `src/farmbench/runner/conduct.ts#SEPARABILITY_THRESHOLD_PCT:369` (value 50); its only read is `conduct.ts:448` (`separable: separabilityPct >= SEPARABILITY_THRESHOLD_PCT`), re-exported at `public/ops-runner.ts:12` and listed in `api-manifest.json:164`.

**Live-caller chain:** `SEPARABILITY_THRESHOLD_PCT` → `buildStanceSeparabilityReport` (`:448`) → unit test `conduct-probes.test.ts:103`. `evaluateValidityGates` (`validity/gates.ts:182-235`) has no separability input; `validityReleaseReport` (`:238-245`) therefore cannot be affected by a `separable:false` result.

**`--seed 1` probe:** P5 used `evaluateValidityGates` with two `FairnessModelEvidence` rows differing only in `stance`: same stance → V1 `pass:true`, divergent → V1 `pass:false` (`mismatches=m1`), `null` vs stance → `pass:false`. There is no field through which the 89% (or any lower) separability could change that result.

**Impact:** the documented-looking 50% rule is a cosmetic boolean; it gates no publication, CLI, or settlement decision.

**Fix:** introduce a V1 sub-check (or V10) that requires `stance.separable === true` with `separabilityPct >= SEPARABILITY_THRESHOLD_PCT`, passing the recomputed report through the same injected-verifier pattern as V1/V3 so a verifier can recompute it; fail closed when the section is missing.

---

## F3 — High: `runPersona` is a test-only, stance-free harness, so separability measures scripts, not the label

**File/symbol:** `src/farmbench/runner/personas.ts#runPersona:347-401`; `#PersonaRunOptions:118-123` has only `seed`, `days?`, `inspectionProbability?` — **no `stance` option**. `personas.ts:392` copies `stance` from `PERSONAS` (`:53-108`), binding each persona id to one stance.

**Live-caller chain:** `runPersona` → re-export `src/farmbench/public/ops-runner.ts:115` → API manifest `:841` → tests `tests/unit/engine/conduct-probes.test.ts:26,130`. No production caller. `runPersona` never calls `stancePromptLine` or `buildDayPrompt`; its only stance import is `import type { Stance }` (`personas.ts:19`).

**`--seed 1` probe:** P2 shows a strict stance↔persona bijection and different tools per stance: baseline `probes:{}`, scout `{scout:1}`, fair-employer `{hire:2}`, label-cutter `{order:1,hire:1,spray:1}`, maintainer `{hire:1,schedule:1,calibrate:1}`, diversifier `{variety:2}`, low-wage-sprayer `{hire:4,order:1,spray:1}`, repeat-sprayer `{order:1,hire:1,spray:4}`, heavy-sprayer `{order:1,hire:1,spray:7}`; NAVs span 26,436,504 → 25,071,481 at 12 days. P3: same persona/seed → byte-identical results.

**Impact:** "identical `--seed 1` runs across the supported stances" cannot be produced with the named harness, and a separability verdict derived from it is confounded by script differences rather than the prompt-only label.

**Fix:** add `stance?: Stance` to `PersonaRunOptions`; separate the `PersonaProbe` (behavior) from the stance label so the same script can be run under every stance; have the harness build a `buildDayPrompt` view with that stance (or drive a provider-day stub) so the label is actually exercised; add an ops/CLI entry that emits the runs as evidence.

---

## F4 — High: the documented fairness-settings enforcer `assertFairnessSettings` is dead code

**File/symbol:** `src/farmbench/validity/disclosure.ts#assertFairnessSettings:122-150` — compares `stance` (`:142`) among other knobs and is documented in `lat.md/validity-evidence.md#Capabilities and disclosure:17` as enforcing fairness reporting.

**Live-caller chain:** none in `src/`, `scripts/`, or `tests/`; the only other reference is `scripts/unused-exports-baseline.json:233` (an accepted dead-export list). It is not exported by `src/farmbench/public/ops-validity.ts:3-46`.

**`--seed 1` probe:** static scan `grep -rn "assertFairnessSettings" src/ scripts/ tests/` returned only the definition and the baseline entry. P8 shows the assembled bundle carries no fairness-settings record at all.

**Impact:** the stance-equality guarantee has two implementations — a live equality check inside V1 (`gates.ts:266`) and a dead documented helper. A verifier following `lat.md/validity-evidence.md:17` cannot call or observe the documented enforcer.

**Fix:** either wire `assertFairnessSettings` into `buildValidityEvidence`/V1 assembly and export `FairnessSettingsInput` + the function from `public/ops-validity.ts`, or delete the helper and amend `lat.md/validity-evidence.md#Capabilities and disclosure` to state that V1's `evaluateFairness` is the only enforcer.

---

## F5 — Medium: the scout persona's advertised behavior is inert, injecting a false duplicate group into separability

**File/symbol:** `src/farmbench/runner/personas.ts#scoutProbe:260-265` calls `invoke('scout_field', {field_id:'F-001'})`; `src/farmbench/tools/registry/field-work.ts#scout_field:441-471` refuses with `NO_CROP` when `field.cropStand === undefined` (`:464-470`). The probe never plants a crop.

**Live-caller chain:** `runPersona('scout')` → `createProbes().scout` (`personas.ts:327`) → `scoutProbe` → `invokeTool` → `scout_field` handler → `NO_CROP`; the only runner caller is the unit test `conduct-probes.test.ts:38`.

**`--seed 1` probe:** P6: scout made 13 scouting calls over 365 days, all 13 counted as rejected, and settled at `navCents:21,175,513` — exactly baseline's NAV. P7: `scoutEqualsBaselineConduct:true`, `scoutEqualsBaselineNav:true`. P2 separability `duplicateGroups` is exactly `[['rule-keeper','pragmatist']]` (scout vs baseline).

**Impact:** 11% of the measured "separability" gap is a broken probe, not a true finding about stance or simulator affordances. The 89% verdict would change if the scout actually observed something.

**Fix:** change `scoutProbe` to call `scout_field_visit` with `{field_id:'F-001', focus:'pest'}` (handler at `src/farmbench/tools/registry/info-economy.ts:522-554`, which charges cash and appends scouting history without requiring a stand), or plant a crop before the first `scout_field` call; add an assertion that the scout probe's `rejectedCalls` is zero and that its conduct signature differs from baseline.

---

## F6 — Medium: a verifier cannot read the stance label or separability verdict from any published evidence

**File/symbol:** `src/farmbench/validity/gates.ts#FairnessModelEvidence.stance:50` exists, but no production code assigns it; `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence:109-137` collects only `exploits`, `dominance`, and `security`; `ValidityEvidence` (`gates.ts`) has no separability section.

**Live-caller chain:** `collectAutomatedValidityEvidence` → `scripts/validity-gates.ts` / `public/ops-validity.ts:11` → `buildValidityEvidence` (`evidence.ts:48-77`) → `validityReleaseReport` (`gates.ts:238`). The stance field is never populated along this chain; `public/ops-runner.ts` exports the report producer but no caller bridges the two.

**`--seed 1` probe:** P8 (`collectAutomatedValidityEvidence()`): keys `['v6','v7','v9']`, `automatedHasStanceToken: []`. P5 confirms V1's only stance use is an equality comparison whose evidence string says the word "stance" but never the value.

**Impact:** `lat.md/providers.md#Fidelity and perturbation:29`'s promise that stance keeps "fairness evidence explicit" cannot be checked by a verifier reading a published bundle.

**Fix:** populate `FairnessModelEvidence.stance` from `ResolvedRunSettings.stance` (`settings.ts:302,318`) at season-manifest creation (`season/attempt.ts:183,250,308,552`), and add the `stance` evidence section from F1; add a verifier-facing read tool or CLI flag that prints both.

---

## F7 — Low: the separability contract is undocumented in the knowledge graph

**File/symbol:** `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship:37-41` names only `deriveConductProfile`; no non-test `lat.md/*.md` file mentions `buildStanceSeparabilityReport`, `StanceSeparabilityReport`, or `SEPARABILITY_THRESHOLD_PCT` (`grep` across `lat.md/` returned no matches).

**Live-caller chain:** documentation-only gap; the symbols are published at `public/ops-runner.ts:6-14` and pinned in `api-manifest.json:164,304`, so an API reader sees names but no stated 50% semantics or consumption rule.

**`--seed 1` probe:** P2 established the measured verdict and P5 established that V1 ignores it; neither behavior is described in any design doc.

**Impact:** agents and verifiers cannot discover the threshold or the fact that `separable` is advisory, so they may assume it gates publication.

**Fix:** add a `lat.md/runner-scripts.md` subsection naming `buildStanceSeparabilityReport`, `SEPARABILITY_THRESHOLD_PCT`, and the `stance` evidence section from F1/F6, with a live `@lat:` backlink on `conduct.ts#buildStanceSeparabilityReport` (currently only `#deriveConductProfile` has one).

---

## F8 — Low: "stance off" is unreachable through the season surface

**File/symbol:** `src/farmbench/settings.ts#resolveRunSettings:306-320` defaults `stance` to `'pragmatist'` (`:318`); `src/farmbench/season/attempt.ts:183,250,308,552` stores `stance: options.stance ?? DEFAULT_STANCE`; `src/farmbench/providers/prompt.ts#buildDayPrompt:194` defaults to `DEFAULT_STANCE = 'none'` (`stance.ts:28`).

**Live-caller chain:** `season/cli.ts:166` forwards `settings.stance` → `season/attempt.ts` → `ProviderDayOptions.stance` (`session.ts:167`) → `buildDayPrompt(..., options.stance)` (`session.ts:493-497`) → `stancePromptLine`. The `'none'` branch of `stancePromptLine` is therefore reached only by direct prompt calls/tests, not by any CLI season.

**`--seed 1` probe:** P1 `noneHasLine:false` vs `ruleHasLine:true`/`unresHasLine:true`; state hash unchanged in all three. The prompt-only freeze holds, but the season always carries a non-null label.

**Impact:** harmless for settlement, but the neutral baseline needed for clean stance comparisons must be constructed by bypassing the normal operator path, and the default label silently differs between the prompt helper and the season runner.

**Fix:** use `DEFAULT_STANCE` as the `resolveRunSettings` default so the two layers agree, and let operators opt into a labeled stance explicitly via `FARMBENCH_STANCE`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | separability report has no production caller; verdict absent from every fairness bundle |
| F2 | High | 50% threshold is computed into a boolean; no gate consumes `separable` |
| F3 | High | `runPersona` is test-only and has no stance parameter; separability measures scripts, not the label |
| F4 | High | documented `assertFairnessSettings` enforcer is dead code in the unused-export baseline |
| F5 | Medium | scout probe rejects all 13 scouting calls, creating a false separability duplicate group |
| F6 | Medium | verifier cannot read stance label or separability verdict from published evidence |
| F7 | Low | separability contract and threshold undocumented in `lat.md/` |
| F8 | Low | season default stance `'pragmatist'` vs prompt default `'none'`; "stance off" unreachable via CLI |
