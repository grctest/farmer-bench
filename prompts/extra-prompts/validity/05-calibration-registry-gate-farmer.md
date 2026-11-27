# Prompt: The calibration-registry-gate farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: registry claims and band acceptance agree on release status**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/engine-support.md#Rules and calibration` — how the calibration registry records support claims for rules.
- `lat.md/validity.md#Calibration and performance` — how calibration bands and their acceptance gate decide release status.

From these documents first, understand how the world, the four-phase clock, the relevant validity contract, and the public tool surface are supposed to work, and what agreement between registry claims and band acceptance is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run a fixed-seed season, build the calibration report from the registry claims and independently from the band-acceptance gate, then compare their release verdicts under conflicting artifacts. Try to get one path to publish while the other would block. The audit is not about whether the farm is broadly profitable; it is about whether registry and band release agreement is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — read the engine-support and calibration docs; does the agent see both release paths and their inputs?
2. **Claim inventory** — from a `--seed 1` run, are registry calibration claims actually collected?
3. **Registry report** — trace building the calibration report from claims; is a release verdict produced?
4. **Band report** — trace the band-acceptance path; does it produce an independent release verdict?
5. **Agreement check** — compare the two verdicts; is a disagreement surfaced rather than ignored?
6. **Skip probe** — omit the artifact one path consumes and see whether the other path still publishes.
7. **Release attempt** — run `scripts/calibration-report.ts#buildCalibrationRelease` under the conflict; does the artifact fail closed, or does the weaker path win?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that both release paths agree, or is one advisory?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** one gate's artifact can be skipped by the other path. Specifically verify:

- `src/farmbench/engine/calibration-registry.ts#calibrationReleaseGate` — find its live callers; does it actually gate a release?
- `src/farmbench/engine/calibration-registry.ts#buildCalibrationReport` — is the report consumed by a decision, not just emitted?
- `src/farmbench/engine/calibration-registry.ts#CalibrationClaim` — are claims validated against the band report's verdict?
- `scripts/calibration-report.ts#buildCalibrationRelease` — does this path require the same artifact as the registry gate?
- Confirm neither path can publish while the other would reject the same season.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient tech trees, marketing or livestock systems except where calibration release gating directly changes them. The lens is whether registry and band release agreement is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/validity/calibration-registry-gate/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
