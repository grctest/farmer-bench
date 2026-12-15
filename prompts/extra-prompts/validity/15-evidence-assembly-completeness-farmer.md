# Prompt: The evidence-assembly-completeness farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: an evidence bundle is complete only when every section is present and release paths honor that completeness**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/validity-evidence.md#Automated evidence assembly` — how the bundle is assembled and marked complete.
- `lat.md/validity.md#Publication gates` — how completeness maps to a publish/no-publish decision.
- `lat.md/validity-evidence.md#Baselines` — which sections must be supplied as evidence.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what evidence completeness is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run `scripts/validity-gates.ts --collect` with only a base file that omits V1–V5/V8, then try to publish; inspect whether `validityEvidenceComplete` and the release path reject the incomplete bundle. The audit is not about whether the farm is broadly profitable; it is about whether evidence completeness is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — read the assembly and publication docs; does the agent see which sections are mandatory (V1–V9 plus V13)?
2. **Assemble** — call `buildValidityEvidence` with a partial input; are absent sections left absent rather than defaulted?
3. **Automated collection** — run `collectAutomatedValidityEvidence`; which sections are generated and which stay opt-in?
4. **Completeness check** — does `validityEvidenceComplete` require both all mandatory sections and all passing?
5. **Missing-section report** — does `missingEvidenceSections` return the specific gate ids that failed?
6. **Partial-probe** — publish a bundle with one section removed via `--collect --base`; does the release block?
7. **Release wiring** — does `scripts/release.ts#runReleaseWorkflow` consult evidence completeness at all?
8. **Evidence and settlement** — does an incomplete bundle produce an observable publication block, or is it advisory?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `--base` can substitute for the live V7 dominance sweep, and the strict profile is unreachable because `--strict` is never parsed. Specifically verify:

- `src/farmbench/validity/evidence.ts#buildValidityEvidence` — are missing sections truly omitted so gates fail closed?
- `src/farmbench/validity/evidence.ts#validityEvidenceComplete` — trace its live callers; does the publish gate use it, and does the collection path use the same policy?
- `src/farmbench/validity/evidence.ts#missingEvidenceSections` — is the gap report consumed by a blocking decision or only written to the collection artifact?
- `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence` — which sections can `collectDeterministicChecks` skip, and do those skips fail closed?
- `src/farmbench/validity/gates.ts#ValidityEvidence` — all sections optional; confirm `evaluateValidityGates` uses `missing()` for each absent section.
- `scripts/validity-gates.ts#runCollection` — does its `--base` merge let externally supplied sections mask missing evidence?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `scripts/validity-gates.ts#runCollection` `missing` array and the `--collect` exit code — the agent must see specific missing gate ids surface as a nonzero exit published evidence; a `--base` section that substitutes for a live sweep is the finding.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient tech trees, marketing or livestock systems except where an evidence-completeness rule directly changes them. The lens is whether evidence completeness is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/validity/evidence-assembly-completeness/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
