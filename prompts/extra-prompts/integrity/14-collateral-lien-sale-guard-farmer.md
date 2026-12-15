# Prompt: The collateral lien sale guard farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: pledged assets cannot be sold and covenant remedies change cash rather than only emitting notices**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/finance.md#Lender covenants and collateral` — pledges, lien release and covenant remedies.
- `lat.md/land-water.md#Leases` — leased-land assets that can be pledged as collateral.
- `lat.md/marketing-channels.md#Ecosystem markets` — market sales that could touch pledged assets.

From these documents first, understand how the world, the four-phase clock, the relevant lender contract, and the public tool surface are supposed to work, and what sale blocking and cash-moving remedies are supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Pledge an asset to a lender, attempt to sell it through a market tool, then breach a covenant and inspect the cash/ledger effect via the lender test harnesses. The audit is not about whether the farm is broadly profitable; it is about whether pledged sales are blocked and covenant remedies debit cash observably and correctly.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — read the lender/land/market docs; does the agent see which assets are pledged and their lien status?
2. **Pledge** — file lender documents so an asset becomes pledged collateral with no release.
3. **Sale probe** — attempt to sell the pledged asset through a market tool; is the sale blocked?
4. **Lien guard** — trace `lienSaleGuard`; does it gate the actual sales handler, not just produce a notice?
5. **Covenant check** — trace `checkLenderCovenants`; does it evaluate breaches on live state and NAV?
6. **Remedy probe** — breach a covenant; does `covenantRemedy` debit cash/fees or only emit a notice?
7. **Settlement** — confirm any waiver fee or rate step-up is posted to the ledger and changes cash.
8. **Evidence and settlement** — does a fixed-seed `--seed 1` year plus the lender harnesses show blocked sales and cash-moving remedies, or are they advisory-only?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a sale of collateral or a covenant breach produces a notice but no blocking or debit at some outlet — the guard has live sale-path callers and the covenant remedy debits cash, but `sell_product` checks the lien against the product id rather than the sold lot id, default settlements run `memo_only`, and covenant pricing starts only at `COVENANT_CHECK_DAY` (306). Specifically verify:

- `src/farmbench/engine/lender.ts#lienSaleGuard` — find its live callers; does the sales handler actually block a pledged sale without a lien release?
- `src/farmbench/engine/lender.ts#checkLenderCovenants` — is it invoked on live state so a breach is detected during the season?
- `src/farmbench/engine/lender.ts#covenantRemedy` — find its live callers; does the waiver fee or rate step-up change `finance.cashCents` and post a ledger entry?
- `src/farmbench/engine/ledger.ts#postLedgerEntry` — does any covenant remedy route through a real balanced posting rather than a notice-only record?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `get_lender_status` and the `state.programsState.applications` pledge view — does a fixed-seed `--seed 1` run surface lien/pledge state and a cash-debiting remedy so the agent can see a blocked sale or a fee, or is the status advisory-only?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where the lender/collateral lens directly changes them. The lens is whether collateral sale blocking and cash-moving covenant remedies are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/integrity/collateral-lien-sale-guard/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
