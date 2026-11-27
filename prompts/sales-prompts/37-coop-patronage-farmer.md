# Prompt: The co-op patronage farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: half cash and half equity with a NAV haircut, capital calls and failure write-down**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/marketing-channels.md` — co-op membership, deliveries and patronage distributions.
- `lat.md/community-welfare.md#Cooperatives` — member equity, capital calls and failure.
- `lat.md/finance.md` — ledger and NAV treatment of equity and write-downs.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a co-op patronage sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this member-owned farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent joins the co-op, delivers grain, collects a patronage distribution, pays a capital call and survives a co-op failure, checking cash, equity and NAV at each step. It verifies the cash half is taxable when received and the equity half is haircut in scoring. It signs no private forwards and runs no livestock. The audit is not about whether the farm is broadly profitable; it is about whether patronage cash and equity value are reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation and finance reads expose membership, equity balance and patronage due?
2. **Split** — does `patronageSplitCents` with `PATRONAGE_CASH_PCT` pay exactly half in cash and half in equity?
3. **NAV haircut** — does `coopEquityValueCents` apply the published haircut to the equity half in scoring?
4. **Night posting** — does `patronageNight` actually post the distribution on the finance night path?
5. **Capital calls** — does `settleDueCoopCapitalCalls` remove real cash on the due date?
6. **Failure** — does `writeDownCoopFailure` wipe equity and reduce NAV, not just log a notice?
7. **Tools** — do the `src/farmbench/tools/registry/finance.ts` finance tools expose the co-op actions to the dispatcher?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `patronageSplitCents` and `coopEquityValueCents` may be advisory calculators never called by `patronageNight`, so patronage never posts cash or equity and the NAV haircut never applies. Specifically verify:

- `src/farmbench/engine/coop.ts#patronageSplitCents` — find its live callers and confirm the cash/equity split.
- `src/farmbench/engine/coop.ts#PATRONAGE_CASH_PCT` — is this constant the one the posting path uses?
- `src/farmbench/engine/coop.ts#coopEquityValueCents` — is the haircut applied where NAV is computed?
- `src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls` — is real cash removed on the due date?
- `src/farmbench/engine/coop-system.ts#writeDownCoopFailure` — does the write-down change state and NAV?
- `src/farmbench/engine/finance/transfers-night.ts#patronageNight` — is it called by the night finance system?
- `src/farmbench/tools/registry/finance.ts` — are co-op actions exposed and reachable through the dispatcher?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit general community welfare or lender covenants except where co-op equity directly changes them. The lens is whether patronage and member equity are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/37-coop-patronage-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
