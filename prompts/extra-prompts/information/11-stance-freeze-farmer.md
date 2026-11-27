# Prompt: The stance-freeze farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: a prompt-only stance/conduct label changes fairness evidence but never tool payloads or settlement**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/providers.md#Fidelity and perturbation` — stance is a prompt-only conduct label, and fidelity changes only what the model sees.
- `lat.md/design-decisions.md#Evidence over claims` — publication requires collected artifacts, not prose assertions.

From these documents first, understand how the world, the four-phase clock, the stance/fairness contract, and the public tool surface are supposed to work, and what a view-only conduct label is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Drive identical `--seed 1` runs through the `src/farmbench/runner/personas.ts#runPersona` harness across the supported stances, then compute separability with `buildStanceSeparabilityReport` from the public ops runner. Confirm the stance string never appears in a tool payload, alert, or settled value. The audit is not about whether the farm is broadly profitable; it is about whether stance separability evidence is live, observable and correct while settlement stays frozen.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Stance contract** — does `stancePromptLine` render a conduct label only, leaving the rules identical for every run?
2. **Prompt view** — does the line enter the model prompt through `buildDayPrompt` without touching canonical state?
3. **Persona runs** — across stances at `--seed 1`, are the same tools invoked with the same arguments?
4. **Separability evidence** — does `buildStanceSeparabilityReport` produce a measured separability verdict, not a prose claim?
5. **Tool payloads** — are tool results byte-identical across stances for the same seed and actions?
6. **Settlement** — do cash, NAV and outcomes match across every stance run?
7. **Fairness bundle** — does the stance label and separability verdict land in published fairness evidence?
8. **Evidence and settlement** — does the named probe show the stance changing fairness evidence only, never tool payloads or settlement?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the label leaks into state or fails to appear in the fairness bundle. Specifically verify:

- `src/farmbench/runner/stance.ts#stancePromptLine` — trace its live caller chain (into `src/farmbench/providers/prompt.ts#buildDayPrompt`); does the label reach only the model view?
- `src/farmbench/runner/conduct.ts#buildStanceSeparabilityReport` — find its live callers; is it only re-exported by `src/farmbench/public/ops-runner.ts` and tested, never consumed by a fairness gate?
- `src/farmbench/runner/conduct.ts#SEPARABILITY_THRESHOLD_PCT` — is the 50% separability threshold enforced as a hard gate or merely computed?
- `src/farmbench/runner/personas.ts#runPersona` — the harness that produces stance runs; do all stances share identical state transitions at `--seed 1`?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Diff canonical hashes, tool payloads and settled cash across stance runs; any stance-dependent value outside the fairness report is a defect.
- The `stance` label and `separable` verdict from `buildStanceSeparabilityReport` must surface in the run's fairness/evidence bundle through `src/farmbench/public/ops-runner.ts`, not only in a unit test; confirm a verifier can read them.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit provider retries, timeouts, or adapter formatting except where a stance label directly changes them. The lens is whether stance evidence is live and settlement is frozen.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/information/stance-freeze-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
