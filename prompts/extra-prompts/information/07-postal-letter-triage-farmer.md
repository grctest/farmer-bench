# Prompt: The postal-letter-triage farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: required actions in letters actually dispatch tools and carry real, connected value**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/information-programs.md#Physical letters and light triage` — how letters arrive, what required actions they name, and how triage is supposed to dispatch work.

From these documents first, understand how the world, the four-phase clock, the letter-triage contract, and the public tool surface are supposed to work, and what a real, tool-dispatching letter action is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads each delivered letter, follows its required action through the named tool (including a lab-report submission), and checks that the action mutated state and settled into a real outcome. It treats a letter that merely records intent or a lab report disconnected from tested value as a defect. The audit is not about whether the farm is broadly profitable; it is about whether letter triage is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do `buildObservation` and the info reads surface delivered letters, their required actions and enabling tools?
2. **Templates** — do `LETTER_TEMPLATES` define required actions grounded in real state rather than decorative text?
3. **Tool exposure** — are the letter-routing and lab-report tools in `src/farmbench/tools/registry/letters.ts` registered, routed and callable under `--seed 1`?
4. **Routing** — does `routeLetter` dispatch the required tool or merely record an intent notice?
5. **Lab report** — is a submitted lab report connected to an actual test whose value changes state?
6. **Decision effect** — does completing a letter's required action change a work order or settled outcome?
7. **Settlement** — do any letter-driven costs or benefits land in the ledger rather than only in text?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that required actions dispatched real tools, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `routeLetter` may record intent only, and a lab report may have no connection to any tested value, so letter triage is advisory-only. Specifically verify:

- `src/farmbench/engine/letters.ts#LETTER_TEMPLATES` — find its live caller chain; are required actions grounded in state?
- `src/farmbench/engine/letters.ts#routeLetter` — does it dispatch a real tool and mutate state rather than logging intent?
- `src/farmbench/tools/registry/letters.ts` — are the letter and lab-report tools exposed, routed and callable from a fixed-seed run?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm a lab report's value is tied to an actual tested value that reaches a decision.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit professional consultations or information dating except where a letter's required action directly changes them. The lens is whether letter triage is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/information/postal-letter-triage-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
