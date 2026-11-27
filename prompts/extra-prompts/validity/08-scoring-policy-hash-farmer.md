# Prompt: The scoring-policy-hash farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: scoring identity is bound into sealed result provenance, and public artifacts must not disclose seeds**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/provenance-integrity.md#Canonical hashing` — how sealed results are fingerprinted and verified against tampering.
- `lat.md/scoring.md#NAV and outcomes` — how scoring rules and liquidation haircuts determine NAV and outcomes.
- `lat.md/validity.md#Independent verifiers` — how independent verifiers check sealed provenance.

From these documents first, understand how the world, the four-phase clock, the relevant scoring contract, and the public tool surface are supposed to work, and what stable-yet-sensitive scoring-identity binding is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run a fixed-seed season, seal its result, then use a harness that calls `src/farmbench/runner/results.ts#verifySealedRunResultRecord` against a deliberately tampered record and `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed` against a public artifact. Do not probe by editing a source constant or asking for a runtime haircut knob — the hash already includes both haircut tables; the real audit is whether sealed provenance and seed-disclosure assertions actually detect a tampered record. The audit is not about whether the farm is broadly profitable; it is about whether scoring identity is live, observable and correctly bound.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — read the hashing, scoring and verifier docs; does the agent see the policy hash, version and haircuts that define scoring identity?
2. **Scoring run** — from a `--seed 1` season, are NAV and outcomes produced by the authoritative scoring function?
3. **Policy identity** — confirm `SCORING_POLICY_HASH` already binds both haircut tables and `SCORING_POLICY_VERSION`, so source editing is not the test.
4. **Seal** — trace `resultProvenanceFingerprint`; does the sealed result carry the scoring identity?
5. **Tamper probe** — alter a sealed-result field and verify; does `verifySealedRunResultRecord` detect the tampering?
6. **Version binding** — trace how a version change would alter the sealed binding identity without editing a runtime knob.
7. **Seed-disclosure probe** — feed a public artifact containing a seed to `assertPublicArtifactDisclosesNoSeed`; is it rejected?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that scoring identity travels with results and seeds stay out of public artifacts, or is the hash cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the hash already includes both haircut tables, so changing a source constant is not the real test — the audit is whether sealed provenance and seed-disclosure assertions actually detect a tampered record. Specifically verify:

- `src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH` — find its live callers; does it include both haircut tables and feed the sealed-result fingerprint?
- `src/farmbench/engine/scoring.ts#SCORING_POLICY_VERSION` — is the version bound into the sealed identity?
- `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` — confirmed inside the hash; trace consumption, do not add a runtime knob.
- `src/farmbench/engine/scoring.ts#scoreFarmRun` — does it consume the policy identity so the identity tracks the rules?
- `src/farmbench/runner/results.ts#resultProvenanceFingerprint` — does the fingerprint include the scoring identity?
- `src/farmbench/runner/results.ts#verifySealedRunResultRecord` — does verification fail on a tampered record?
- `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed` — does it catch a seed leak in a public artifact?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Does a verification failure or seed-disclosure violation surface as a blocking validity-gate status to an operator or agent, not just a thrown error?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient tech trees, marketing or livestock systems except where scoring identity directly changes them. The lens is whether scoring-identity binding and seed-disclosure enforcement are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/validity/scoring-policy-hash/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
