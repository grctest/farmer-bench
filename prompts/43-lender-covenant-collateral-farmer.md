# Prompt: The lender-covenant and collateral farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a covenant keeper** whose edge is credit access — satisfying lender tests, pledging and releasing collateral, surviving review windows, and using guarantees to keep term credit available. The purpose is to find out whether this narrower lender-relations tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/finance.md` — Lender covenants and collateral, Credit and debt, Obligations/tax/bankruptcy.
- `lat.md/enterprise-economics.md` — Upkeep, insurance, and lending (covenants, guarantees).
- `lat.md/land-water.md` — Parcels and ownership (mortgages, tenure feeding collateral).
- `lat.md/scoring.md` — NAV and outcomes (collateral value, forced-liquidation haircuts).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — finance tool groups, dry-run previews, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night finance order, and the public tool surface are supposed to work, and what a covenant-clean borrower is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of keeping this farm fully bankable and profitable. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent monitors covenant tests, pledges eligible collateral, guards liened assets from sale, files lender packages inside review windows, and prices guarantees when they unlock credit. It does not trade markets or expand acreage — bankability is the whole edge, and unlike the liquidity manager (who manages cash day to day) it manages the lender relationship that makes the cash available.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — covenant status, borrowing base, eligible collateral; does the agent see tests, thresholds, and headroom?
2. **Covenant tests** — evaluating covenants and applying remedies on breach.
3. **Collateral** — pledging and releasing liens, lien-sale guards blocking guarded sales, borrowing-base draws.
4. **Review windows** — lender package status, document requirements, review-window timing.
5. **Guarantees** — guarantee fees unlocking otherwise denied credit, and their cost.
6. **Distress interaction** — covenant pressure alongside overdrafts, emergency micro-credit, and rating events.
7. **Credit access** — does a fixed-seed 365-day year reward covenant discipline with available, affordable credit and punish breaches through remedies, or are covenants cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a bankable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/lender.ts#` (`LENDER_COVENANTS`, `COVENANT_THRESHOLDS`, `checkLenderCovenants`, `covenantRemedy`, `borrowingBaseCents`, `eligibleCollateralCents`, `recordCollateralPledge`, `recordLienRelease`, `lienSaleGuard`, `lenderPackageStatus`, `lenderReviewWindowOpen`, `GUARANTEE_FEE_BPS`, `ADVANCE_RATE_PCT`).
- `src/farmbench/engine/credit.ts#` (`creditDecision`, `creditProductAvailable`, `creditRateBps`, `creditRatingFromApplications`, `applyRatingEvent`, `CALIBRATED_LENDERS`, `commercialDenialReason`, `EMERGENCY_MICRO_LOAN_CAP_CENTS`, `applyOverdraftDistress`).
- `src/farmbench/engine/state/land-state.ts` (parcel tenure, mortgages feeding collateral) and `src/farmbench/engine/scoring.ts#scoreFarmRun` (NAV treatment of pledged assets, forced-liquidation haircuts).
- `src/farmbench/tools/registry/finance.ts#` (pledge, release, package, and guarantee tools) — are arguments expressible and rejections mapped to enabling tools?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do covenant tests, review deadlines, and borrowing-base headroom surface with enabling tools before a breach or denial?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit daily cash positioning, production depth, or marketing except where a covenant decision directly changes them. The lens is whether lender relations are live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/lender-covenant-collateral-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
