# Prompt: The forage-seed-byproduct farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: hay priced by tested RFV while seed has no revenue path at all**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/marketing-channels.md` — how forage/hay lots are tested, listed and sold.
- `lat.md/crops.md#Forage enterprise` — forage establishment, RFV testing and hay lots.
- `lat.md/catalog-domains.md` — seed and byproduct catalog entries and their cost/sale roles.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a forage/seed/byproduct sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this forage-and-seed farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent cuts and stores hay, tests RFV, calls the public forage sale tool, and tries to sell seed and byproducts. It checks whether RFV changes settled price and whether any seed/byproduct revenue path exists at all. The audit is not about whether the farm is broadly profitable; it is about whether forage and byproduct value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` surface forage lots, storage, RFV test results and sale tools?
2. **Storage** — `FORAGE_STORAGE`: are stored hay lots real state that a sale can debit?
3. **RFV test** — does a tested RFV actually change the quote, or is the test an advisory notice?
4. **Forage sale** — call `sell_forage` through the dispatcher; confirm the engine-derived quote is authoritative and a caller-supplied price is rejected.
5. **Seed path** — `seedOrderDepositCents`: is seed buy-only, and is there any tool that sells seed?
6. **Byproduct path** — `sellLivestockProduct` byproducts: is there a live byproduct sale, or does it no-op?
7. **Settlement ticket** — trace cash/receivable posting for hay and confirm no phantom seed/byproduct revenue.
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** RFV testing may only decorate a flat hay price, while seed is a purchase-only catalog input and the byproduct branch of livestock-product sales may have no live caller. Specifically verify:

- `src/farmbench/tools/registry/markets.ts` sell_forage — is it exposed, reachable and settled, and does it use tested RFV?
- `src/farmbench/engine/forage.ts#FORAGE_STORAGE` — find live callers; are stored lots debited on sale?
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` byproducts — is any byproduct sale reachable?
- `src/farmbench/engine/input-market.ts#seedOrderDepositCents` — confirm seed is cost-only and has no revenue counterpart.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit grain drying, mycotoxin grading or livestock nutrition except where a forage or byproduct sale directly changes them. The lens is whether forage/seed/byproduct value flow is live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/58-forage-seed-byproduct-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
