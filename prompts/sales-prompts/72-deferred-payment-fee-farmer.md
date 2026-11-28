# Prompt: The deferred-payment-fee farmer

You are auditing FarmBench for agentic readiness under **one narrow sales lens: the published deferred-payment storage-fee schedule is charged once from state, cannot be waived by the caller, and lands in cash beside any buyer-default haircut**. The purpose is to find out whether delayed settlement has a real price, not a published calculator with no live caller.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/marketing-channels.md#Forward contracts and collections` — deferred pay and receivables.
- `lat.md/enterprise-economics.md#Chains and sale paths` — single authority for price and fee.
- `lat.md/finance-night.md` — Night settlement and posting order.
- `lat.md/finance.md#Ledger` — single posting and cash reconciliation.
- `lat.md/scoring.md` — receivables and NAV buckets.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent running a full 365-day season with one narrow deferred-settlement revenue stream at a fixed seed (for example `--seed 1`). Trace exposure, gating, settlement and recurrence through the public tool surface; do not invoke a live model provider without explicit operator authorization. Treat every documented mechanic as suspect until a live caller and a cash posting are found; a published helper with no caller is the finding.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does status expose the deferred term, the storage-fee schedule, the collection day and the counterparty standing before the sale is accepted?.
2. **Fee authority** — does `deferredPayStorageFeeCents` derive the charge from bushels and days, with a caller fee argument ignored?.
3. **Receivable recognition** — does the sale book a state-derived receivable net of the live fee once, rather than booking gross and deducting later?.
4. **Default** — does `BUYER_DEFAULT_HAIRCUT_PCT` apply to the outstanding receivable once, without also double-charging the storage fee?.
5. **Collection** — does the Night pass move the receivable to cash on the due day exactly once, and does a withdrawn or rebooked sale fail closed?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `deferredPayStorageFeeCents` is a published calibrated helper whose live caller must be proven; a fee that never reaches the ledger is a finding. Specifically verify:

- `src/farmbench/engine/calibrated-finance.ts#deferredPayStorageFeeCents`, `src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_HAIRCUT_PCT` — that the published schedule is the one actually charged.
- `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/finance/transfers-night.ts`, `src/farmbench/tools/registry/markets.ts` — that recognition, default and collection share a single live path.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/deferred-payment-fee-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe.
