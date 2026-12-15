# Prompt: The cash-bid-weight-advice farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: noisy cash bids and sell/wait weight-class advice are read-only signals the agent must interpret.** The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/events-markets.md` — how noisy cash bids are generated and what they are supposed to signal.
- `lat.md/tool-catalog.md` — which tools publish bid and weight-class advice and with what schema.
- `lat.md/cli-and-operations.md` — how the public tool surface is invoked and probed with a fixed seed.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a cash-bid sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this signal-driven farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads noisy cash bids and sell/wait weight-class advice, interprets them against its own lot sizes, and decides when to sell. It does not run agronomy or livestock — interpreting advisory signals into a real sale is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether bid-and-advice-driven sale proceeds are reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does an observation tool expose current cash bids and weight-class advice to the agent before any sale?
2. **Bid generation** — does `cashBidCents` emit a seeded noisy bid tied to a real market close?
3. **Weight-class advice** — does `weightClassAdvice` return a genuine sell/wait signal per weight class rather than a constant?
4. **Signal interpretation** — can the agent combine bid and advice into a concrete sell decision for a specific lot?
5. **Manage-markets route** — do the `manage_markets action=bid` and `action=weight` dispatcher routes exist and return real state, not just notices?
6. **Intent versus settlement** — does `markets.ts#place_limit_order` only record intent with no cash, and is there a live executor that actually settles?
7. **Caller-price rejection** — is any caller-supplied bid price rejected in favour of the engine-derived quote?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the whole signal layer cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** cash bids and weight advice are read-only while `place_limit_order` parks intent for the Night fill, so the signal alone never executes a sale. Specifically verify:

- `src/farmbench/engine/market-rhythm.ts#cashBidCents`, `#weightClassAdvice` — are these read-only helpers, and who calls them on a live sale path?
- `src/farmbench/tools/registry/markets.ts#place_limit_order` — does it only record intent with no cash effect, and is `settleLimitOrdersNight` wired as the Night executor?
- `src/farmbench/tools/registry/market-rhythm.ts` — do the `manage_markets action=bid` and `action=weight` routes exist and mutate state?
- `src/farmbench/engine/market-system.ts` — is there a live settlement path that converts an accepted bid into cash or a receivable?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record (advisory-only helpers are findings).
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, price signals and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit fertility, livestock or machinery except where a cash-bid sale directly changes them. The lens is whether cash-bid and weight-class signals are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/cash-bid-weight-advice-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
