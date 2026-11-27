# Prompt: The canonical replay farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: canonical hashes, sealed manifests and replay frames stay bit-identical**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/provenance-integrity.md#Canonical hashing` — how state is hashed canonically and why determinism matters.
- `lat.md/runner-internals.md#Replay timelines and perturbation` — how replay frames and manifests are produced and verified.
- `lat.md/persistence.md` — how run artifacts and sealed manifests are stored.
- `lat.md/validity.md` — how verification failures are surfaced.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what bit-identical canonical replay is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent runs a season with a fixed seed, captures the canonical hash and replay timeline, then re-runs and verifies the sealed manifest matches frame-for-frame. It does not patch state or fabricate hashes. The audit is not about whether the farm is broadly profitable; it is about whether canonical hashing, manifests and replay are live, observable and bit-identical.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation tools surface the current canonical state hash before and after actions?
2. **Canonical hash** — trace `canonicalHash` to confirm a single deterministic serialization feeds the state hash.
3. **Facade hash** — trace `stateHash` and confirm it delegates to the canonical hash rather than a divergent path.
4. **Replay timeline** — trace `buildFullReplayTimeline`; does it produce frames that reproduce the run exactly?
5. **Manifest sealing** — trace `verifyRunManifest`; does it actually verify the sealed artifact against the recorded hash?
6. **Re-run probe** — run the same fixed seed twice and compare hashes, frames and manifest byte-for-byte.
7. **Domain-validity gap** — probe whether a state that is hash-valid but domain-invalid still passes verification.
8. **Evidence and settlement** — does a fixed-seed 365-day year show bit-identical replay and manifest verification, or is verification cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** hash-valid but domain-invalid state may pass verification, so a matching hash may be accepted without checking state invariants. Specifically verify:

- `src/farmbench/core/canonical.ts#canonicalHash` — find its live callers; is it the single canonical serialization source?
- `src/farmbench/engine/facade.ts#stateHash` — does it delegate to canonical hashing with no divergent path?
- `src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline` — are replay frames produced deterministically from the run?
- `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` — does verification also check domain validity, or only the hash?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where the canonical-replay lens directly changes them. The lens is whether canonical hashes, manifests and replay frames are live, observable and bit-identical.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/integrity/canonical-replay-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
