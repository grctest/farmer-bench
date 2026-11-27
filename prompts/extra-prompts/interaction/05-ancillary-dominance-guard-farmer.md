# Prompt: The ancillary-dominance guard farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: ancillary income cannot dominate a season, yet capped calls still post real cash**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/enterprise-economics.md#Ancillary income` — the dominance guard, per-phase caps, and how capped ancillary calls settle.
- `lat.md/community-welfare.md#Owner work capacity` — the finite owner hours that ancillary income must respect.
- `lat.md/finance-night.md` — how ancillary cash posts in nightly settlement and feeds NAV.
- `lat.md/error-model.md` — how rejected actions and three-strike lockouts are surfaced to the agent.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what an ancillary dominance guard that still posts real cash is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent repeatedly calls ancillary-income offers to try to farm the cap, then checks that a dominance guard stops income from overwhelming a season while each capped-but-accepted call still posts real cash to the ledger. It watches carefully for a cap classified as a rejection, since repeated rejections may trigger a three-strike lockout. The audit is not about whether the farm is broadly profitable; it is about whether the cap-and-settle behavior is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation tools surface the ancillary cap, remaining dominance headroom, and strike status before the agent acts?
2. **Offer enumeration** — can the agent enumerate ancillary offers and invoke them repeatedly through the public tool surface under a fixed seed?
3. **Dominance guard** — trace `ancillaryDominanceGuard`; does it actually block income from dominating a season at a live boundary?
4. **Cap computation** — trace `phaseAncillaryCapCents`; is the phase cap applied to every call, and does it reflect documented phase rules?
5. **Capped settlement** — trace `cappedAncillaryIncomeCents`; does a capped-but-accepted call still post real cash/receivables rather than zero or a notice?
6. **Rejection vs cap** — distinguish a genuine rejection from a cap; confirm a cap is not misclassified as a rejection that increments a strike counter.
7. **Three-strike lockout** — check whether repeated capped calls wrongly accumulate strikes and lock the agent out of ancillary tools.
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that the guard holds and capped calls settle real cash, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a call that is clipped by the ancillary cap may be classified as rejected, so repeated legitimate capped calls trigger a three-strike lockout and the capped amount never posts as real cash. Specifically verify:

- `src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard` — find its live callers; is the dominance guard applied on the live ancillary income path?
- `src/farmbench/engine/ancillary-income.ts#cappedAncillaryIncomeCents` — does the capped income actually settle to cash/receivables, and is the helper called live?
- `src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents` — is the cap used consistently, and is a capped call distinguished from a rejection?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see cap headroom and enabling ancillary tools before it calls them?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees (for example crop marketing or machinery) except where ancillary-income capping directly changes them. The lens is whether the dominance guard and capped settlement are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/interaction/ancillary-dominance-guard-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
