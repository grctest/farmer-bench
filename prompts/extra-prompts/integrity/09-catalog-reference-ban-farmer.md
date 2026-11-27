# Prompt: The catalog reference ban farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: stored state holds copied ids, never live catalog objects**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/state-seams.md#Catalog references` — the rule that state stores copied catalog ids, not live objects.
- `lat.md/catalog-domains.md#Registers and realism data` — what the catalog registers contain and how they are bundled.
- `lat.md/state-model.md` — how state is serialized and reloaded, which would expose any held references.
- `lat.md/catalog-loaders.md` — how catalog bundles are loaded and hashed.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what the catalog-reference ban is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent builds a season, then simulates a catalog edit between sessions to confirm stored runs are unaffected because they hold copied ids. It does not hand-edit state or inject objects into the store. The audit is not about whether the farm is broadly profitable; it is about whether the no-live-reference rule is live, observable and correctly enforced.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation tools surface stored catalog ids distinctly from catalog definitions?
2. **Catalog load** — trace `hashCatalogBundle` to confirm a bundle has a stable identity independent of state.
3. **State population** — do tools that copy catalog data into state store only ids, never object references?
4. **Guard invocation** — trace `assertNoCatalogReferences`; is it actually called on commit and reload?
5. **Mutation probe** — alter a catalog register between sessions and check whether a stored run's behavior changes.
6. **Serialization** — confirm a serialized/reloaded snapshot contains ids, not embedded catalog objects.
7. **Long-season check** — does a fixed-seed season keep state decoupled from catalog edits throughout?
8. **Evidence and settlement** — does a fixed-seed 365-day year show state unaffected by catalog edits, or can a held reference silently mutate stored runs?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a catalog edit may silently mutate stored runs through a held reference, so the no-reference guard may be advisory or missing on some state paths. Specifically verify:

- `src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences` — find its live callers; is it invoked on every commit and reload?
- `src/farmbench/catalog/loader.ts#hashCatalogBundle` — does the catalog have a stable hash used to bind state to a bundle version?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Search for state fields that hold catalog objects rather than ids, and record them as reference leaks.
- Confirm a catalog edit cannot change a persisted run's stored ids or derived behavior.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where the catalog-reference lens directly changes them. The lens is whether copied-id storage is live, observable and correctly enforced.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/integrity/catalog-reference-ban-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
