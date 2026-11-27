# Prompt: The standard-flag-neutrality farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: explicit standard flags do not change stateHash or enable realism-only physics**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/architecture.md#Rulesets and comparability` — standard runs share code but must keep legacy-identical hashes, while realism opt-in changes physics.
- `lat.md/engine-support.md#Rules and calibration` — operational rules and calibration defaults that must not vary with an explicit standard flag.
- `lat.md/spatial-realism.md` — the guarantee that standard runs never allocate rasters and stay legacy-identical.
- `lat.md/design-decisions.md` — determinism, comparability and immutability as publication gates.
- `lat.md/simulation.md` — the four-phase clock and canonical tick order that flags must not perturb.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what standard-flag neutrality is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent runs the same seeded farm with implicit defaults and with explicit standard spatial flags, then compares stateHash, system order and NAV for exact equality. It does not chase varieties, trade grain or run livestock — hash neutrality under explicit flags is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether explicit standard flags are live, observable and hash-neutral.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — under `--seed 1`, does the agent see the resolved ruleset and spatial flags, and can it pass explicit standard flags through the public surface?
2. **Ruleset parsing** — drive `parseRulesetId`; are unknown rulesets rejected and `standard` resolved exactly as documented?
3. **Spatial resolution** — drive `resolveSpatialConfig` with explicit `STANDARD_SPATIAL` flags; is the result identical to the implicit standard default?
4. **Hash neutrality** — compare stateHash with and without explicit standard flags; does a flag alone change the hash?
5. **Physics gating** — confirm an explicit standard flag does not allocate rasters or enable zone/cell physics reserved for realism.
6. **System order** — confirm `CANONICAL_SYSTEM_ORDER` is unchanged and no realism system enters a standard tick.
7. **NAV comparability** — earlier audits found different standard hashes with identical NAV; verify whether equal NAV can still hide hash drift.
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that explicit standard flags are hash-neutral, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** earlier audits found different standard hashes with identical NAV. Specifically verify:

- `src/farmbench/engine/run-config.ts#STANDARD_SPATIAL`, `#REALISM_SPATIAL` — are these the constants actually consumed by run creation, or duplicated values?
- `src/farmbench/engine/run-config.ts#parseRulesetId`, `#resolveSpatialConfig` — find their live callers; does an explicit standard selection resolve to the same config as the default?
- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` — does any flag append a realism system to a standard tick?
- `src/farmbench/engine/tick.ts#runTick` — does it throw on system-set divergence so a silent physics change breaks loudly?
- `src/farmbench/engine/scoring.ts#scoreFarmRun` — do equal NAV runs still produce equal stateHash under differing standard flags?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit realism-v1 feature depth, calibration tuning or marketing except where an explicit standard flag directly changes them. The lens is whether explicit standard flags are live, observable and hash-neutral.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/spatial/07-standard-flag-neutrality-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
