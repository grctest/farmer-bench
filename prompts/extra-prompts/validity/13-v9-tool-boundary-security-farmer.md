# Prompt: The V9 tool-boundary security farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: the V9 evidence record is genuinely produced by tool-boundary and seed-disclosure checks that can fail a release**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/validity.md#Independent verifiers` — gates must recompute evidence, not trust supplied booleans.
- `lat.md/design-decisions.md#Gameability resistance` — why a stub evidence record must not pass V9.
- `lat.md/public-api.md#Tool envelopes` — the declared tool boundary that V9 is supposed to measure.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what tool-boundary and seed-disclosure enforcement is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run `scripts/validity-gates.ts --self-check` and `--collect`, inspect the V9 evidence in each, then supply a stub `declaredToolsOnly: true` with a real secret in a public payload and see whether V9 can still pass. The audit is not about whether the farm is broadly profitable; it is about whether V9 security evidence is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — read the verifier, gameability, and tool-envelope docs; does the agent see what V9 must prove?
2. **Declared surface** — enumerate `providerVisibleTools()` and `exportToolSchemas()` as the real declared/exposed lists.
3. **Boundary measurement** — does `measureToolBoundary` compare declared against exposed tools and detect an undeclared tool?
4. **Secret scan** — does `secretExposureScan` find a real credential value in a public payload?
5. **V9 record** — is `capabilityEnforcementReport` built from measured inputs, or from a bare `declaredToolsOnly` boolean?
6. **Seed disclosure** — are `assertSeedDisclosure` and `promptParityGate` invoked by any release path?
7. **Gate evaluation** — does `ValidityGateId` V9 fail closed on forbidden capabilities, exposed secrets, or missing declared-tool evidence?
8. **Evidence and settlement** — does a stub V9 record get rejected and a real boundary breach block release, or is V9 cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the V9 secret-exposure scan is vacuous on the release path because no secrets or public payloads are supplied, and the seed-disclosure/parity helpers only feed a conditional V12 with no release step. Specifically verify:

- `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport` — does the release path supply real secrets and public payloads, or does the default empty list make V9 vacuous?
- `src/farmbench/validity/capabilities.ts#measureToolBoundary` — trace its live callers; is the real measurement used in both evidence collection and the production verifier?
- `src/farmbench/validity/capabilities.ts#secretExposureScan` — are real secret values supplied, or is the default empty list honored?
- `src/farmbench/validity/disclosure.ts#promptParityGate` — its only caller is `evaluateDisclosureGate` for V12; is V12 mandatory or conditional, and does any release step produce disclosure evidence?
- `src/farmbench/validity/disclosure.ts#assertSeedDisclosure` — is a leaked seed or broken commitment ever a release blocker?
- `src/farmbench/validity/gates.ts#ValidityGateId` — confirm V9 exists and fails closed on `SecurityGateEvidence` defects.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `scripts/validity-gates.ts#runSelfCheck` `capabilities` field and the V9 result in `validityReleaseReport` — the agent must see a concrete tool-boundary or disclosure failure surface as a blocked gate; a V9 `pass: true` sourced from a vacuous secret scan is the finding.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient tech trees, marketing or livestock systems except where a tool-boundary or disclosure rule directly changes them. The lens is whether V9 security evidence is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/validity/v9-tool-boundary-security/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
