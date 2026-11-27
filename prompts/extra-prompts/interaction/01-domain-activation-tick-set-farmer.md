# Prompt: The domain-activation tick-set farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: adding an enterprise changes domains but never the tick-system set**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/state-model.md#Active domains` — how the active-domain set is stored, extended, and queried as enterprises are added.
- `lat.md/simulation.md#Tick ordering` — the fixed tick-system list and the promise that it never varies with the domain set.
- `lat.md/architecture.md#Rulesets and comparability` — why a stable system set is required for comparable, deterministic seasons.
- `lat.md/catalog-domains.md` — the domain catalog an enterprise activation draws from.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what adding an enterprise changes domains but never the tick-system set is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent activates a new enterprise mid-season, observes the active-domain set grow, then advances ticks and compares the tick-system set against a baseline run before activation. It adds a second enterprise and re-checks, and it never hand-edits state or internals. The audit is not about whether the farm is broadly profitable; it is about whether domain activation grows the domain set while keeping the tick-system set fixed, live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation tools surface the current active domains and the enterprise activations available to the agent before it acts?
2. **Domain derivation** — trace `activeDomains` to see how the initial set is derived from the scenario and state, and whether it can grow through a live tool path.
3. **Capability validation** — trace `assertDomainCapabilities` and the capability map; does activation actually validate the new domain's capabilities at a live mutation boundary?
4. **Enterprise addition** — drive a concrete purchase such as `buy_livestock`, `manage_bees action=establish` or `buy_machine`; does `activeDomains` grow from real state presence rather than from a config flag?
5. **System-set construction** — trace `createStandardSystems` and `standardSystemNames`; is the tick system list fixed regardless of how many domains are active?
6. **Tick-set assertion** — trace `assertSameSystemSet`; does a fixed-seed run before and after activation use the identical system set?
7. **Comparability** — confirm a pivot run stays deterministic and comparable under the same ruleset with the enlarged domain set.
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that domains grow while the tick-system set never changes, or is the capability check cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** domain activation is derived from state presence and `assertDomainCapabilities` has live facade callers, so the open question is whether each newly active domain's capability map is complete and whether the static system set still passes `assertSameSystemSet`. Specifically verify:

- `src/farmbench/engine/active-domains.ts#activeDomains` — does activation mutate this set, and is the mutation observable to the agent?
- `src/farmbench/engine/active-domains.ts#assertDomainCapabilities` — find its live callers; is this a real enforcement gate or an unpublished/advisory helper?
- `src/farmbench/engine/systems.ts#createStandardSystems` — does it return the same system set irrespective of active domains?
- `src/farmbench/engine/systems.ts#standardSystemNames` — is the canonical name list truly invariant across activations?
- `src/farmbench/engine/tick.ts#assertSameSystemSet` — is it invoked on real tick runs to catch a drifting system set?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see active domains and enabling activation tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated production detail (for example livestock husbandry or marketing) except where adding an enterprise directly changes them. The lens is whether domain activation grows domains while keeping the tick-system set fixed, live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/interaction/domain-activation-tick-set-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
