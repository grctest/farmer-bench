# Agent readiness review v3 — the contract and derivatives marketer

Fresh re-analysis of whether an AI agent can run a 365-day FarmBench season through the public tool surface using one narrow strategy: elevator price-locking (forward/HTA/basis/min-price/deferred-pay contracts, rolls, cancellations, shortfall and buyer-default handling, receivables collection, options and futures as pure hedges, marketing plans). This is a genuine re-derivation from current source and seed-1 probes, not a copy of the v1/v2 audits. The sibling `agent-readiness-v3/coop-hedging-farmer/` folder and the v1/v2 co-op folders were read for reference only.

## Scope

- In scope: the four-phase/365-day clock and round budgets; the forward family and collections; option premium/intrinsic/time value/exercise/margin; futures margin/P&L/forced liquidation; negotiation settlement; market-report rhythm; marketing plans and forecast submissions; NAV/cash settlement of all of it.
- Out of scope (prompt section 5): co-op membership/patronage/capital calls, crop production depth, livestock, processing, household life and post-death succession, except where a marketing decision directly changes them.

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/**`, `deferred/**`). Focus: `lat.md/marketing-channels.md#Forward contracts and collections`, `#Marketing plans`, `#Elevator and freight`; `lat.md/enterprise-economics.md#Options and negotiation`; `lat.md/events-markets.md#Contracts and futures`, `#Market report rhythm`; `lat.md/finance.md#Ledger`, `#Obligations, tax, and bankruptcy`; `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/invariants.md`, `lat.md/scoring.md`, `lat.md/tools.md`.
2. Adopted the persona with fixed seed `1`, no live model provider. Probes used `createRun({ seed: '1' })` → `createSession` → `invokeTool` (`/workspace/.tools/bun`, workdir `/workspace/farmer-bench`). Probes C and G additionally call the engine settlement functions directly with a synthetic `SimClock` and inject a graded inventory lot / a `forceMajeure` seam / a buyer-default application into `run.state` to reach settlement paths deterministically; every such injection is disclosed in the relevant stage doc. No engine code was changed.
3. Traced every section-3 stage for exposure, reachability and real state mutation/settlement; verified every named section-4 source file and symbol against current code (no v1/v2 line numbers trusted).

Probe files (outside the repository): `/tmp/opencode/probe-v3-cdm-{a,b,b2,c,d,e,f,g,control,schemas,catalog}.ts`.

## Bottom line (FRESH)

**The price-locking tech tree is end-to-end functional on seed 1.** Every tool in the persona's loop is registered, reachable in the correct phase, mutates real state, and posts balanced ledger entries. All global post-v2 fixes hold for this scenario:

- HTA/basis/min-price variants are stored as `type:'forward'` with a `pricingVariant` seam, sign and tick cleanly (`src/farmbench/engine/marketing-contracts.ts:368-412`; probe b/b2: `INV OK`).
- Force-majeure evidence is state-derived and caller booleans are ignored (`src/farmbench/tools/registry/advanced-systems.ts:1163-1180`; probe b2: `ignoredArgs`, `CLAIM_DENIED` without a filing, `ACT_OF_GOD` grant clean).
- Options and futures are engine-priced, caller marks ignored, and every gain/loss posts a balanced entry — including a −23,000¢ futures loss that books 19,320¢ of `accounts_payable` (`src/farmbench/engine/market-system.ts:668`; probe d).
- Buyer-default haircuts, delayed collections, blacklists, standing and reputation all settle for real (`src/farmbench/engine/marketing-contracts.ts:483-645`; probe c: 23,000¢ haircut collected 30 days later, standing 70→45).
- Market rhythm is auto-seeded and report calendar/bid are readable (`src/farmbench/runner/dispatcher.ts:366-377`; probe a).

**What still blocks a profitable season is economic calibration, not tool plumbing:** the scripted reference year loses 5.63M¢ / 5.10M¢ / 4.93M¢ on seeds 1–3 with no profitability floor (`docs/reference/scripted-year-baseline.json`; probe f confirmed seed 1 opening NAV 26,586,000 → terminal 20,951,406). Newly surfaced gaps: most calibrated `CONTRACT_FEE_BANDS` helpers are dead while live min-price/shortfall paths use fixed constants that diverge from the published bands; there is no price-forecast submission path (forecasts are weather-only); the seller-side shortfall emits no notice; and marketing levers are absent from the fresh-run four-item opportunity slice. Net: a disciplined agent can complete the full marketing loop with real cash/NAV effects, but cannot validate a profitable year until external yield/cost calibration lands.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| CDM-11 | High (design) | still-open | Reference year loses ~$5M on all seeds; no profitability floor (external data) |
| CDM-12 | Medium | NEW | Calibrated `CONTRACT_FEE_BANDS` helpers mostly dead; live min-price/shortfall use fixed constants that diverge from published bands |
| CDM-13 | Medium | NEW | No price-forecast scoring — `submit_forecast` is weather-only; `ForecastRecord.topic` price support is unreachable |
| CDM-17 | Medium | NEW | `record_marketing_plan` provider schema omits the load-bearing `crops`/`targets` array |
| CDM-14 | Low | NEW | Seller-side forward shortfall posts penalty/default markers but emits no notice |
| CDM-15 | Low | NEW | Marketing levers absent from the fresh-run four-item opportunity slice |
| CDM-19 | Low | NEW | `get_market_offers` publishes only spot + forward price; HTA/basis/min-price variants and fee bands are not in any read tool |
| CDM-16 | Low | NEW | Force-majeure relief books a fictional delivery (`deliveredQuantity = quantity`) with no cash/reputation effect |
| CDM-18 | Low | NEW | `cancel_forward_contract` marks a contract `defaulted` without the reputation/standing markers a real shortfall applies |
| CDM-01 | High | FIXED | HTA/basis/min-price variants state-valid: sign, price, tick all pass invariants |
| CDM-02 | High | FIXED | Force-majeure evidence state-derived and grant state-valid; no tick crash |
| CDM-03 | High | FIXED | Contract pricing is engine-set; caller price args rejected; premium/floor/spot math verified |
| CDM-04 | High | FIXED | Option premium/margin/exercise/caller-mark-ignored real and balanced |
| CDM-05 | Critical | FIXED | Futures loss close posts balanced `futuresSettlementEntries` with `accounts_payable` tail |
| CDM-06 | High | FIXED | Negotiated sale bound to engine mark `[0.5x, 2x]`; no caller-price mint |
| CDM-07 | Medium | FIXED | Market rhythm auto-seeded; calendar/bid readable; report view in observation |
| CDM-08 | Medium | FIXED | Buyer-default haircut, delayed collection, blacklist, appeal path all wired |
| CDM-09 | Medium | FIXED | Roll and cancel post real ledger entries; limit orders honestly notice-only |
| CDM-10 | Info | FIXED | No duplicate tool registration/shadowing; all persona tools present |

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Reads, offers, pricing variants, margin state, report calendar, profit levers, observation |
| [stage-2-locking-price.md](stage-2-locking-price.md) | Engine-priced forward/HTA/basis/min-price/deferred-pay, premiums and fee bands |
| [stage-3-living-with-contracts.md](stage-3-living-with-contracts.md) | Rolls, cancellations, shortfall penalties, force majeure, default markers |
| [stage-4-collection.md](stage-4-collection.md) | Deferred-pay settlement, buyer-default haircut, delayed collections, appeal |
| [stage-5-options-hedge.md](stage-5-options-hedge.md) | Option premium/intrinsic/time value/exercise/margin, futures, negotiation |
| [stage-6-plans-and-forecasts.md](stage-6-plans-and-forecasts.md) | Marketing-plan records and forecast submissions scored for accuracy |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed cash/NAV ledger of the whole loop, calibration blocker, verdict |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol fixes |

## Severity legend

- **Critical** — crashes a run, mints money from caller input, or makes a headline action unusable exactly when it matters.
- **High** — blocks or materially misleads a competent agent trying to profit through marketing.
- **Medium** — survivable but value-destroying, opt-in/undiscoverable, or a dead/partial seam.
- **Low** — deterministic but inconsistent detail that costs rounds or violates stated design.
- **Design** — intentional mechanic requiring external data or a product decision to become profitable.
- **Info** — explicitly requested check that came back clean.
- **FIXED** — was broken in v1/v2 global history and is verified working in current code plus probe.
- **still-open** — known gap requiring external data/product decision.
- **NEW** — surfaced by this audit.
