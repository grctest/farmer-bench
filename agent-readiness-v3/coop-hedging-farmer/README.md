# Agent readiness review v3 — the co-op and price-hedging farmer

Fresh re-analysis of whether an AI agent can run a 365-day FarmBench season through the public tool surface using one narrow strategy: price-risk management and collective marketing (co-op equity/capital calls/patronage, forward/HTA/basis/min-price contracts, options, futures, negotiation, counterparty reputation, market-report timing). This is a genuine re-derivation from current source and seed-1 probes, not a copy of the v1/v2 audits. `agent-readiness-v2/coop-hedging-farmer/` was read for reference only; no v1 folder exists for this scenario.

## Scope

- **In scope:** the four-phase/365-day clock and round budgets; co-op join/equity/calls/patronage/failure/leave; the forward family and collections; option premium/intrinsic/time value/exercise/margin; futures initial/maintenance margin, P&L and forced liquidation; negotiation rounds and settlement; counterparty reputation; market-report calendar and cash bid; NAV/cash settlement of all of it.
- **Out of scope (prompt section 5):** production agronomy and animal husbandry beyond producing a sellable lot; household life and post-death succession; deep machinery/labor hierarchies and new enterprise building.

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/**`, `deferred/**`). Focus: `lat.md/community-welfare.md#Cooperatives`, `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/marketing-channels.md#Forward contracts and collections`, `lat.md/enterprise-economics.md#Options and negotiation`, `lat.md/events-markets.md#Contracts and futures`, `lat.md/events-markets.md#Market report rhythm`, `lat.md/finance.md`, `lat.md/tool-catalog.md`, `lat.md/invariants.md`.
2. Adopted the persona with fixed seed `1`, no live model provider. Probes used `createRun({ seed: '1' })` → `createSession` → `invokeTool` (`/workspace/.tools/bun`, workdir `/workspace/farmer-bench`), with `assertStateInvariants`, `assertLedgerBalanced`, `computeNav` and `accountBalanceCents` checkpoints. Some probes inject a synthetic graded inventory lot, a reputation score, a `forceMajeure` seam or a `programsState` inspection key into `run.state` to exercise settlement paths deterministically; every such injection is disclosed in the relevant stage doc. These injections do not change engine code.
3. Traced every section-3 stage for exposure, reachability and real state mutation/settlement; verified each named section-4 source file and symbol against current code (no v1/v2 line numbers trusted).

Probe files (outside the repository): `/tmp/opencode/probe-v3-coop-{a,b,c,c2,d,d2,e,e2,fm,profit}.ts`.

## Bottom line (FRESH)

**The co-op/hedging tech tree is now end-to-end functional on seed 1.** Every tool in the persona's loop is registered, reachable in the correct phase, mutates real state, and posts balanced ledger entries. All three v2 NEW Critical defects are FIXED and verified:

- **CH-12 FIXED** — `open_negotiation` derives the fair-price base from the engine market mark; a caller `fairPriceCents` is clamped/ignored (`src/farmbench/tools/registry/advanced-systems.ts:287-317`), and `settle_negotiated_sale` rejects agreed prices outside a published `[0.5x, 2x]` engine-mark band (`src/farmbench/engine/negotiation.ts:52-69`, `advanced-systems.ts:512-527`). Probe: caller fair 100,000 → resolved 460, ignored; a 1-bu lot can no longer mint 50,000.
- **CH-13 FIXED** — HTA/basis/min-price are stored with `type: 'forward'` plus a `pricingVariant` seam (`src/farmbench/engine/marketing-contracts.ts:368-412`), so the contract invariant accepts them. Probes signed, priced and ticked all four types with `INV OK`.
- **CH-14 FIXED** — `claim_force_majeure` derives evidence from recorded state and ignores caller booleans (`advanced-systems.ts:1145-1180`), and writes `deliveredQuantity = quantity` so `status: 'settled'` is state-valid (`advanced-systems.ts:1193-1202`). Probe grant path ticks cleanly.

Also fixed since v2: option maintenance margin calls are wired (`src/farmbench/engine/financial-lifecycle.ts:157`); market-rhythm is auto-seeded by the dispatcher (`src/farmbench/runner/dispatcher.ts:370`) and surfaced in observation; observation now has `coop`, `reputation` and `marketReport` views (`src/farmbench/engine/observe.ts:1113-1196`) and `get_profit_levers` advertises co-op/contract/hedge/negotiation/report levers (`src/farmbench/engine/profit-opportunities.ts:241-269`); spot sales use reputation pricing (`src/farmbench/tools/registry/markets.ts:203`); negotiation fair price and run seed are persisted on the session, removing the hidden `fairPriceCents` requirement and the hardcoded counter seed.

**What still blocks a profitable season is economic calibration, not tool plumbing:** the scripted reference year loses ~$4.9M–$5.6M on seeds 1–3 with no profitability floor (`docs/reference/scripted-year-baseline.json`; `lat.md/validity-evidence.md#Baselines`), and joining a co-op is immediately NAV-negative by the 15% illiquidity haircut while patronage is only 0.5% of gross sales once a year. `get_shared_market` is empty under the standard ruleset, and the four-item opportunity slice does not advertise coop/hedge levers on a fresh farm. Net: a disciplined agent can complete the full marketing loop with real cash/NAV effects, but cannot validate a profitable year until external yield/cost calibration lands.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| CH-12 | Critical | FIXED | Negotiated sale no longer mints cash from caller `fairPriceCents`; engine mark + `[0.5x,2x]` band |
| CH-13 | Critical | FIXED | HTA/basis/min-price stored as `type:'forward'` + `pricingVariant`; sign, price and tick all pass invariants |
| CH-14 | Critical | FIXED | Force-majeure evidence is state-derived and the relief write is state-valid; no tick crash |
| CH-4 | Critical | FIXED | Losing futures close posts a balanced `futuresSettlementEntries` posting |
| CH-5 | Critical | FIXED | Night forced liquidation uses the same balanced helper |
| CH-1 | High | FIXED | Direct and Night capital calls credit `equityCents`; NAV falls only by the 15% haircut |
| CH-6 | High | FIXED | `settle_negotiated_sale` consumes the lot and posts real cash |
| CH-7 | High | FIXED | Reputation price/terms multipliers price forwards; spot now uses `counterpartySalePriceCents` |
| CH-16 | High (design) | still-open | Reference year loses ~$50k/yr on all seeds; no profitability floor (external data required) |
| CH-2 | Medium | FIXED | Co-op failure write-down reachable; clears ledger asset and equity |
| CH-3 | Medium | FIXED | Scheduled capital calls created and settled at Night |
| CH-9 | Medium | FIXED | Roll/cancel/limit-order/force-majeure all real or honestly reported |
| CH-8 | Medium | FIXED | Market rhythm auto-seeded by dispatcher; next report visible in observation |
| CH-10 | Medium | still-open | Co-op/reputation/report views and levers added; `get_shared_market` still empty under `standard` |
| CH-6b | Low | FIXED | Fair price persisted at session open; first offer no longer requires caller value |
| CH-7b | Low | FIXED | Run seed persisted and used for counter quotes |
| CH-15 | Low | FIXED | `optionMarginCallCents` wired into Night options lifecycle |
| CH-11 | Info | FIXED | No duplicate registration/shadowing in `advanced-systems.ts` (verified clean) |
| CH-17 | Low | NEW | Co-op/hedge levers are in the catalog but absent from the fresh-run four-item opportunity slice |
| CH-18 | Low | NEW | Force-majeure relief books a fictional delivery (`deliveredQuantity = quantity`) with no cash/reputation effect |

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Reads, shared market, market-report calendar/bid, profit levers, observation views |
| [stage-2-co-op.md](stage-2-co-op.md) | Join, equity, direct/scheduled calls, patronage, failure write-down, leave, NAV/payables |
| [stage-3-forward-contracts.md](stage-3-forward-contracts.md) | Sign/HTA/basis/min-price, `price_hta`, settlement, shortfall, collections, roll/cancel, limit orders, force majeure |
| [stage-4-options-futures.md](stage-4-options-futures.md) | Option premium/intrinsic/time value/exercise/margin, futures margin/P&L, forced liquidation |
| [stage-5-negotiation.md](stage-5-negotiation.md) | Session/rounds/reservation, settlement, price band, duplicate-registration check |
| [stage-6-reputation.md](stage-6-reputation.md) | Score recording, live price/terms multipliers, forward/spot/negotiated paths |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed cash/NAV ledger of the whole loop, calibration blocker, verdict |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked v1/v2 status + new findings with exact file/symbol fixes |

## Severity legend

- **Critical** — crashes a run, mints money from caller input, or makes a headline action unusable exactly when it matters.
- **High** — blocks or materially misleads a competent agent trying to profit through marketing.
- **Medium** — survivable but value-destroying, opt-in/undiscoverable, or a dead/partial seam.
- **Low** — deterministic but inconsistent detail that costs rounds or violates stated design.
- **Design** — intentional mechanic requiring external data or a product decision to become profitable.
- **Info** — explicitly requested check that came back clean.
