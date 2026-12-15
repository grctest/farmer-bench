# Prompt: The closed-period ledger integrity farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: every posting keeps double-entry balance and a closed period cannot be mutated later**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/finance.md#Ledger` — the double-entry posting contract and the chart of accounts.
- `lat.md/invariants.md#Invariant hub` — the ledger balance invariant the assembled state must satisfy.
- `lat.md/finance-night.md#Transfers and compliance` — night-settlement postings and period close.

From these documents first, understand how the world, the four-phase clock, the relevant finance contract, and the public tool surface are supposed to work, and what balanced, immutable-period posting is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run a season, let the night path post and close periods, then use `tests/unit/engine/ledger.test.ts` and `tests/property/engine/ledger.test.ts` to inject an unbalanced posting and a post-close mutation and observe the result. The audit is not about whether the farm is broadly profitable; it is about whether every posting stays balanced and a closed period is immutable, observably and correctly.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — read the finance docs; does the agent see the ledger accounts, trial balance, and any closed-period marker?
2. **Posting** — trace `postLedgerEntry`; does it validate debits equal credits before mutating state?
3. **Balance check** — trace `assertLedgerBalanced`; is it invoked on every posting path, not just in tests?
4. **Trial balance** — trace `trialBalanceCents`; does it reflect the settled postings the agent sees?
5. **Period close** — trace `closePeriod`; does it seal the period against later mutations?
6. **Unbalanced probe** — inject an unbalanced posting; is it rejected or silently accepted?
7. **Post-close probe** — post or mutate after `closePeriod`; is the mutation blocked or allowed?
8. **Evidence and settlement** — does a fixed-seed `--seed 1` year plus `tests/unit/engine/ledger.test.ts` show balance and immutability holding in cash and state, or is the guarantee cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a post-close mutation is accepted at some path — `postLedgerEntry` rejects unbalanced entries and postings at or before `closedAtTick`, but the close is a tick watermark rather than a permanent lock (later ticks open the next period) and the `period_closed:<year>` marker is tracked separately from the watermark, so probe whether every mutation path honors the watermark and whether marker, watermark and trial balance agree. Specifically verify:

- `src/farmbench/engine/ledger.ts#postLedgerEntry` — find its live callers; does every caller validate double-entry balance before state mutation?
- `src/farmbench/engine/ledger.ts#assertLedgerBalanced` — is it called on any live posting/settlement path, or only by tests?
- `src/farmbench/engine/ledger.ts#trialBalanceCents` — find its live callers; does the agent's view consume it?
- `src/farmbench/engine/ledger.ts#closePeriod` — does it block subsequent postings, and is there a persisted closed-period state consulted by `postLedgerEntry`?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `get_credit_status` and the `state.ledger.postings` view — does a fixed-seed `--seed 1` run surface the trial balance and a closed-period status so the agent can see that a post-close mutation was rejected, or is no such status surfaced?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where ledger balance or period close directly changes them. The lens is whether double-entry balance and closed-period immutability are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/integrity/closed-period-ledger-integrity/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
