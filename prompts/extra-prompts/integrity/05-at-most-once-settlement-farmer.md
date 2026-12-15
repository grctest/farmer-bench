# Prompt: The at-most-once settlement farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: ecosystem credits cannot be paid twice by the explicit settlement tool and the Night auto-settlement path**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/marketing-channels.md#Ecosystem markets` — ecosystem-credit payments and their one-time, per-eligibility nature.
- `lat.md/finance-night.md#Lifecycle and structure wear` — the Night settlement cadence that is supposed to settle a verified record once.
- `lat.md/enterprise-economics.md#Diversified enterprises` — annual enterprise payouts as a related at-most-once control.

From these documents first, understand how the world, the four-phase clock, the relevant settlement contract, and the public tool surface are supposed to work, and what at-most-once ecosystem-credit settlement is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. With a fixed-seed `--seed 1` dispatcher probe, drive a verified ecosystem record through the explicit settlement tool and then advance to Night so the auto-settlement path also touches it, and read the ledger for duplicate `credits settled` postings. Do not patch finance state by hand. The audit is not about whether the farm is broadly profitable; it is about whether ecosystem credits settle at most once across both paths, observably and correctly.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — from the docs, identify which verified ecosystem records are eligible for a one-time credit payment.
2. **Explicit settlement** — call the explicit ecosystem-credit settlement tool; does it pay once and write `note: 'credits settled'`?
3. **Night auto-settlement** — advance to Night and trace `src/farmbench/engine/financial-lifecycle.ts` auto-settlement of the same record.
4. **Record-completion guard** — confirm the `ecosystemSettlementMarker` completion marker (typed fields plus note) blocks a second payment.
5. **Dual-path probe** — hit both paths on one verified record and count the cash credits and ledger postings.
6. **Related controls** — trace `claimPayoutCents` and `settleEnergyContracts` via their live callers as at-most-once comparators, not as the lens seam.
7. **Ledger reconciliation** — confirm cash and `other_income` move exactly once for the record.
8. **Evidence and settlement** — does a fixed-seed 365-day year show each ecosystem credit credited once, or can the two paths double-credit?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** both the explicit settlement tool and the Night auto-settlement path write `note: 'credits settled'`; verify whether the record-completion guard truly prevents a double payment when both paths touch the same verified record. Specifically verify:

- `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents` — find its live callers; is the computed payment applied once per eligibility, not on every call?
- `src/farmbench/engine/financial-lifecycle.ts` — trace the Night auto-settlement of ecosystem credits and the `note: 'credits settled'` completion guard.
- `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents` — find its live callers; a related one-off payout comparator only.
- `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` — find its live callers; a related at-most-once comparator, not the lens seam.
- Confirm the completion marker is written before any early-return that could let the second path re-pay.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Does a double-credit attempt surface as a duplicate `credits settled` ledger posting or an idempotency notice in the agent's observation, or is it silent?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit wool/shearing payouts or one-time energy claims, and do not audit general crop or livestock production except where an at-most-once ecosystem payment directly changes them. The lens is whether ecosystem-credit settlement is live, observable and correctly idempotent across both paths.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/integrity/at-most-once-settlement/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
