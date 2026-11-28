# Prompt: The warehouse-receipt-collateral farmer

You are auditing FarmBench for agentic readiness under **one narrow sales lens: stored grain supported by a warehouse receipt is eligible collateral, and a pledged lot cannot be sold until the lien is released**. The purpose is to find out whether pledging inventory changes borrowing capacity and blocks settlement, rather than being a ledger memo a seller can ignore.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — collateral and lender gates.
- `lat.md/marketing-channels.md#Forward contracts and collections` — sale and collection paths.
- `lat.md/finance.md#Ledger` — funds, payables and reconciliation.
- `lat.md/scoring.md` — NAV buckets and forced-liquidation basis.
- `lat.md/invariants.md` — single-writer and state integrity rules.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent running a full 365-day season with one narrow financing-and-sale loop at a fixed seed (for example `--seed 1`). Trace exposure, gating, settlement and recurrence through the public tool surface; do not invoke a live model provider without explicit operator authorization. Treat every documented mechanic as suspect until a live caller and a real cash or borrowing-base effect are found.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does status expose eligible collateral value, pledged ids, payoff prerequisites and the release tool before the agent borrows or sells?.
2. **Eligibility** — does `eligibleCollateralFromState` count only stored grain with a real warehouse receipt and a live lot, with a caller-declared value ignored?.
3. **Borrowing base** — does `collateralAdvanceCents` expand the available credit once per pledge, and does a duplicated or stale pledge fail closed?.
4. **Sale guard** — does `lienSaleGuard` block `sell_spot` and every other outlet on a pledged lot with an `enablingTool`, and does a forged release argument stay ineffective?.
5. **Release and settlement** — does a posted payoff authorise release, after which exactly one sale settles cash and the NAV bucket changes accordingly?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `LIEN_LOCK_MODE` is documented as memo-only, so a sale guard that reports but still settles is the central hypothesis to test. Specifically verify:

- `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `src/farmbench/engine/lender.ts#collateralAdvanceCents`, `src/farmbench/engine/lender.ts#COLLATERAL_PLEDGE_PREFIX`, `src/farmbench/engine/lender.ts#lienSaleGuard` — that receipt-backed grain is really priced and guarded.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, `src/farmbench/engine/scoring.ts#computeNav` — that every outlet enforces the same gate and released collateral reaches NAV once.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/warehouse-receipt-collateral-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe.
