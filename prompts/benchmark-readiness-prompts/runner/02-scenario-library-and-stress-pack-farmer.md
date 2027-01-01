# Prompt: The scenario-library and stress-pack farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: scenarios and personas are configuration probes only — they cannot encode rule or scoring changes, their families and stress packs reference only valid scenarios, and persona signatures remain falsifiable**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the scenario-library surface — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/runner-scripts.md#Personas and scenarios` — persona definitions, signatures, scenario records and seed sets.
- `lat.md/runner-scripts.md#Stress packs and scenario families` — stress packs, weather/market/operational/composite families.
- `lat.md/runner-scripts.md#Scenario library validation` — allowlists, forbidden rule fields and bounds.
- `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship` — the difficulty/observability knobs scenarios may name.
- `lat.md/runner-internals.md#Session snapshots and perturbation` — the perturbation profiles scenarios may reference.

From these documents first, understand how scenarios, stress packs and personas are supposed to be declared and guarded, and what "no rules, only configuration" must guarantee.

## 2. Audit objective

Audit the scenario/persona library as an operator runs it. Do not invoke a live model provider; use deterministic drivers or scripted runs. Exercise a valid scenario, an unknown scenario id, a forbidden rule field, a duplicate family id, a bad `pairedWith` target, an out-of-range day/difficulty/perturbation value, and a persona signature check. Confirm that configuration cannot smuggle rule or scoring changes and that families/packs never point at nonexistent scenarios. The audit is not about farm profitability; it is about whether scenario validation and persona signature evaluation are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real validation or evaluation effect, not a notice-only result):

1. **Scenario inventory** — are `SCENARIOS` ids unique, with known drivers and positive integer horizons?
2. **Field allowlist** — does `SCENARIO_FIELDS` admit only supported configuration and reject unknown fields?
3. **Forbidden rule fields** — does `FORBIDDEN_RULE_FIELDS` reject `rules`, `ruleset`, `scoring`, `scoringFormula`, `toolSemantics`, `errorCodes` and `mechanics` before unknown-field handling?
4. **Value bounds** — are difficulty, the four observability levels (including `missing`), perturbation profiles, `inspectionProbability` in `[0,1]`, stance and `pairedWith` validated?
5. **Families and packs** — do `SCENARIO_FAMILIES` and `STRESS_SCENARIO_PACKS` reference only existing scenarios, with the `assertScenarioFamilies` module-load guard and no duplicate/empty families?
6. **Validation entry points** — is `assertScenarioLibrary` the real guard, and does `assertScenarioRulesImmutable` only delegate (no extra checks, no module-load hook)?
7. **Loading and running** — do `loadScenario` / `runScenario` reject unknown ids and keep the driver's resolved observability level unchanged?
8. **Seed sets** — does `scenarioSeedSet` expand deterministically (for example 200 seeds) with a canonical fingerprint?
9. **Personas** — do `PERSONA_IDS` and `PERSONAS` carry declared stances and expected signatures, and does `evaluatePersonaSignature` make each claim falsifiable?
10. **Dominance** — do `isStrictlyDominated` / `findStrictlyDominated` fail a scattering/duplicate persona rather than accepting a free-form script?
11. **Evidence** — does a fixed-seed scripted run produce observable evidence that scenario validation and persona signatures work, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the scenario and persona helpers are live and enforce their boundaries. Specifically verify:

- `src/farmbench/runner/scenario-library.ts#SCENARIOS`, `#SCENARIO_FAMILIES`, `#STRESS_SCENARIO_PACKS`, `#SCENARIO_FIELDS`, `#FORBIDDEN_RULE_FIELDS`, `#assertScenarioLibrary`, `#assertScenarioFamilies`, `#assertScenarioRulesImmutable`, `#loadScenario`, `#runScenario`, `#scenarioSeedSet`, `#scenarioFamily`, `#familyFidelityReport`
- `src/farmbench/runner/personas.ts#PERSONA_IDS`, `#PERSONAS`, `#runPersona`, `#evaluatePersonaSignature`, `#isStrictlyDominated`, `#findStrictlyDominated`
- Confirm every family and pack id resolves through `loadScenario`, and that no scenario record can reach `applyDifficulty` with rule fields.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on scenario/persona configuration validation and family/pack integrity. Do not audit farm mechanics beyond what scenario configuration directly drives. Do not weaken a validation guard or delete a negative test; report the gap instead. Expected rejections (unknown id, forbidden field, bad bound) are successful outcomes; a silent accept is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/benchmark-readiness/runner/scenario-library-and-stress-pack-farmer/` under `prompt_results/` (separate from the other result roots). Within it create markdown documents mapping each stage of the scenario/persona loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed scripted run showing the observed result.
