# Findings and fixes — fairness-knob-pinning farmer

Severity ordered. Runtime probes via Node 26 (`/tmp/opencode/fb-probe-validity.mjs`). `bun` absent — see blocker.

## F-02-01 (HIGH) — fairness evidence is not derived from a seed-1 season

**Source-verified.** `buildValidityEvidence` (`src/farmbench/validity/evidence.ts:58-78`) maps supplied inputs only. `collectAutomatedValidityEvidence` auto-fills V6/V7/V9; V1 is opt-in (`lat.md/validity-evidence.md#Automated evidence assembly`: "externally derived V1–V5 and V8 remain opt-in"). `FairnessModelEvidence` (`gates.ts:44-57`) is produced by operator tooling, not by `buildObservation`, the dispatcher, or the season attempt. `evidenceFromInput` (`publish-gate.ts:68-76`) adds only V10 from a board file.

**Runtime-probed.** A complete hand-supplied evidence object passed V1; nulling one knob (`perturbation: null`) failed V1 with `runKnobsPinned=false`. No automated derivation path was found by full-repo grep.

**Agent impact.** The prompt's stage 2–3 ("enumerate knobs from a seed-1 run", "is each knob backed by a pinned evidence section?") cannot be satisfied through play; the record is advisory unless an operator supplies it.

**Fix.** Construct `FairnessModelEvidence` in `collectAutomatedValidityEvidence` from the season's seed commitment, opening-state hash, prompt template hash, rules/catalog/tools/settings hashes and the five run knobs, and keep the independent seed verifier required by V1.

## F-02-02 (MEDIUM) — `assertFairnessSettings` has no live caller

`src/farmbench/validity/disclosure.ts:122` is published and described in `lat.md/validity-evidence.md#Capabilities and disclosure` as pinning seven hashes plus five knobs, but full-repo grep finds no `src/` or `scripts/` caller; it appears only in `scripts/unused-exports-baseline.json:227` and tests. Fix: call it from the automated evidence collector (F-02-01) or document it as a test-only helper.

## F-02-03 (MEDIUM) — coverage is closed over an 11-field type, not over what the model can observe

**Source-verified.** `FairnessModelEvidence` (`gates.ts:44-57`) pins `seedSetHash`, `startStateHash`, `promptHash`, `rulesHash`, `toolsHash`, `settingsHash` and five run knobs (`inspectionProbability`, `stance`, `difficulty`, `observability`, `perturbation`). `evaluateFairness` compares models field-by-field (`:283-296`) and requires all five knobs non-null (`:304-315`). There is no enumeration of "every knob that changes observations" — e.g. `cellM`/ruleset (`engine/run-config.ts`) or LOD/observability tier (`lat.md/design-decisions.md#Realism behind data presence`) are not represented. Adding a new observing knob requires a type/gate edit; nothing fails closed automatically.

**Runtime-probed.** `gate.missingKnob` → `publishable:false`, evidence `"runKnobsPinned=false"`; mismatches in hash fields also fail (source-verified `:283-296`).

**Agent impact.** A new observation-affecting knob could silently escape the fairness record, violating "every knob that changes what a model sees".

**Fix.** Add a `FAIRNESS_KNOB_IDS` registry (mirroring `GATE_NAMES`) covering rules/cell size, observability tier, inspection, stance, difficulty, perturbation and tool schema hash; derive both the evidence type and the gate loop from it, with a coverage assertion.

## F-02-04 (LOW) — publication remains CLI-only

No `publish` tool exists in `tools/registry.ts` or `input-schema-fallbacks.json`; `farmbench publish` is a CLI dry run (`cli.ts:213-241`). The "try to publish incomplete evidence" stage cannot be performed by a tool-calling agent. Fix: add a read-only status tool (see validity/01 F-01-01).

## Blocker / non-findings

`bun` not installed. `bun run farmbench smoke --seed 1` and `bun run validity:gates` were **not** run; no claim about a real 365-day fairness evidence set is made.
