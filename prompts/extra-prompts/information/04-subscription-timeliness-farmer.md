# Prompt: The subscription-timeliness farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: subscriptions buy real fidelity and timeliness, not just better-looking metadata**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/information-programs.md#Sensors and subscriptions` — how a subscription improves reading fidelity, lag and visit cost, and what it is supposed to deliver.

From these documents first, understand how the world, the four-phase clock, the subscription fidelity/timeliness contract, and the public tool surface are supposed to work, and what a paid subscription is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent subscribes, pays the visit cost, then compares reading noise, lag and delivered values before and after subscription to confirm the paid-for timeliness is real. It never accepts improved metadata as proof that a reading changed. The audit is not about whether the farm is broadly profitable; it is about whether subscription fidelity and timeliness are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do `buildObservation` and the info reads surface available subscriptions and their enabling subscribe tool?
2. **Tool exposure** — is the subscribe action registered, routed and callable from a fixed-seed `--seed 1` run?
3. **Fidelity effect** — does `subscriptionNoiseMultiplier` tighten actual readings once subscribed?
4. **Timeliness** — do `advisedLagDays` and `advisedVisitCostCents` reflect a real, paid-for reduction in lag?
5. **Reading delivery** — does the subscribed reading actually change value, or only the reported metadata?
6. **Cost settlement** — is the visit cost a real cash debit and not merely displayed?
7. **Decision effect** — does the fresher, tighter reading change a work order or settled outcome?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that paid fidelity/timeliness landed, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** subscription metadata may improve (noise, lag, visit cost fields) without ever changing a paid-for reading, making the purchase cosmetic. Specifically verify:

- `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier` — find its live caller chain; does it change a real reading?
- `src/farmbench/engine/info-subscriptions.ts#advisedLagDays` — is the lag used by a live consumer that delays delivery?
- `src/farmbench/engine/info-subscriptions.ts#advisedVisitCostCents` — is the visit cost actually charged on settlement?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit owned sensors or professional consultations except where a subscription's fidelity or timeliness directly changes them. The lens is whether subscription fidelity and timeliness are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/information/subscription-timeliness-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
