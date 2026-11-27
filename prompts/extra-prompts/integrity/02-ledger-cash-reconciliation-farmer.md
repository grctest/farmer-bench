# Prompt: The ledger-cash reconciliation farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: ledger cash always equals finance.cashCents after any posting**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/finance.md#Ledger` — the double-entry posting model and how cash is represented on the ledger.
- `lat.md/invariants.md#Invariant hub` — the fail-fast check that is supposed to assert cash reconciliation.
- `lat.md/finance-night.md` — when receivables, deferred pay and term loans are posted and reconciled.
- `lat.md/validity.md` — how reconciliation failures are surfaced as validity errors.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what ledger-to-cash equality is supposed to guarantee after every posting.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent sells grain, pays suppliers, takes term loans and lets receivables age, checking after each posting that ledger cash equals `finance.cashCents`. It does not hand-edit finance state or bypass the ledger. The audit is not about whether the farm is broadly profitable; it is about whether cash reconciliation is live, observable and correct after every posting.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation tools expose ledger balances and `finance.cashCents` before any posting?
2. **Spot cash posting** — does a cash sale post to the ledger and move `finance.cashCents` by exactly the same amount?
3. **Receivable posting** — does a deferred payment post a receivable without disturbing cash, then settle it into cash at Night?
4. **Deferred pay and term loans** — do these post through the ledger and remain reconciled until their Night settle point?
5. **Night reconciliation** — trace the batched finance settlement and confirm cash still equals the ledger sum at day close.
6. **Balance computation** — check `accountBalanceCents` as the authoritative ledger sum used by the equality check.
7. **Hub assertion** — confirm `assertStateInvariants` actually invokes the ledger balance check on each posting, not just on demand.
8. **Evidence and settlement** — does a fixed-seed 365-day year show cash and ledger reconciling at every posting, or is the check advisory?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** receivables, deferred pay and term loans may reconcile only at Night, leaving mid-day postings unchecked or unbalanced. Specifically verify:

- `src/farmbench/engine/ledger.ts#assertLedgerBalanced` — find its live callers; is it invoked after every posting or only at Night?
- `src/farmbench/engine/ledger.ts#accountBalanceCents` — does this compute the ledger cash sum that must equal `finance.cashCents`?
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — does the hub call the ledger balance check for every posting path?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit taxes, insurance or broader NAV valuation except where the cash-reconciliation lens directly changes them. The lens is whether ledger-to-cash equality is live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/integrity/ledger-cash-reconciliation-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
