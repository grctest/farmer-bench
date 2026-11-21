# Agent readiness review v2 — the co-op and price-hedging farmer

Fresh re-analysis of whether an AI agent can run a profitable 365-day FarmBench season through the public tool surface using one narrow strategy: price-risk management and collective marketing (co-op equity/calls/patronage, forward/HTA/basis/min-price contracts, options, futures, negotiation, counterparty reputation, market-report timing). This is a **re-analysis**, not a copy of `agent-readiness/coop-hedging-farmer/`: every claim was re-derived from the current source and re-probed with fixed seed `1`.

## Scope

- **In scope:** the four-phase/365-day clock and round budgets; co-op join/equity/calls/patronage/failure; forward-family contracts and collections; option premium/intrinsic/time value/exercise/margin; futures initial/maintenance margin and forced liquidation; negotiation rounds, reservation price and settlement; counterparty reputation; market-report calendar/cash bid; NAV/settlement of all of the above.
- **Out of scope (per prompt section 5):** production agronomy and animal husbandry beyond producing a sellable lot; household life and post-death succession; deep machinery/labor hierarchies and new enterprise building.

## Method

1. Read the non-test `lat.md/*.md` knowledge graph (focus: [[lat.md/community-welfare.md#Cooperatives|Cooperatives]], [[lat.md/community-welfare.md#Counterparty reputation|Counterparty reputation]], [[lat.md/marketing-channels.md#Forward contracts and collections|Forward contracts and collections]], [[lat.md/enterprise-economics.md#Options and negotiation|Options and negotiation]], [[lat.md/events-markets.md#Contracts and futures|Contracts and futures]], [[lat.md/events-markets.md#Market report rhythm|Market report rhythm]], [[lat.md/finance.md#Ledger|Ledger]], [[lat.md/tool-catalog.md#Markets and logistics|Markets and logistics]], [[lat.md/invariants.md#Invariant hub|Invariant hub]]), plus root `README.md`, `agent-readiness/implementation-status.md`, `CHANGELOG.md`, and the v1 audit as reference only.
2. Adopted the persona with fixed seed `1`, no live model provider. Probes used `createRun({ seed: '1' })` → `createSession` → `invokeTool` (`/workspace/.tools/bun`) with `assertStateInvariants` / `assertLedgerBalanced` / `computeNav` checkpoints. Some probes inject a synthetic graded inventory lot or mark-to-market price into `run.state` to exercise settlement paths deterministically; those injections are disclosed in the relevant stage docs.
3. Verified each v1 finding against current code and source line numbers; re-ran the loop end to end and added new findings.

Probe keys: **P1** orientation/registry; **P2** co-op join → direct call → scheduled call → failure → leave; **P3** forward/HTA/roll/cancel/limit-order; **P4** options; **P5** futures flat/losing close; **P6** negotiation + settlement; **P7** negotiated-price exploit; **P8** force-majeure validity.

## Bottom line (FRESH)

The market-institution tree is now **mostly real state mutation rather than notice-only**, and most v1 blockers are fixed: capital calls credit equity, scheduled calls and failure write-downs are reachable, losing futures closes post balanced ledger entries, negotiated sales post cash, reputation multipliers price forward deliveries, and roll/cancel tools mutate contracts. But the v2 loop is **still not agent-ready**, and the Wave C fixes introduced three new critical defects:

- **NEW Critical — HTA, basis and min-price contracts are accepted by `sign_marketing_contract` but rejected by `assertStateInvariants`** (`src/farmbench/engine/state/invariants.ts:1060`); the next `end_phase` throws `TypeError: forward contract ... is invalid` (P3/P8). The persona's core HTA action kills the run.
- **NEW Critical — `settle_negotiated_sale` settles at a caller-supplied `fairPriceCents`-derived price with no market/catalog band** (`src/farmbench/tools/registry/advanced-systems.ts:441`, `:469`, `:510`; `src/farmbench/engine/negotiation.ts:67`): P7 minted 50,000¢ on a 1-bushel lot worth 460¢.
- **NEW Critical — `claim_force_majeure` writes `status:'settled'` with `deliveredQuantity:0`**, violating `src/farmbench/engine/state/invariants.ts:1121-1125`; the next tick throws (P8). Its evidence flags are also caller-supplied (`advanced-systems.ts:1139-1143`).

Remaining open from v1: market-report timing is still opt-in (though the tool description now says so), orientation still has no co-op/reputation/market-report view and no co-op/hedging profit levers, `get_shared_market` is empty under the standard ruleset, negotiation still requires `fairPriceCents` on every offer and hardcodes the counter seed, option margin calls are still dead code, and the reference year still loses ~$50k on all seeds with no profitability floor.

Net: **the settlement plumbing is real and most v1 dead ends are gone, but the two headline hedging actions (HTA pricing and force-majeure relief) now crash the run and the negotiation fix is an unbounded money mint.** A disciplined agent can complete a plain-forward co-op/hedge loop with real cash effects; it cannot safely run the advertised price-institution tech tree end to end until the three new critical defects are fixed.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| CH-12 | Critical | still-open (NEW) | Negotiated sale mints cash from caller-chosen `fairPriceCents`; no price band |
| CH-13 | Critical | still-open (NEW) | `hta`/`basis`/`min_price` contracts fail contract invariant; next tick throws |
| CH-14 | Critical | still-open (NEW) | `claim_force_majeure` writes an invalid settled contract -> tick crash; evidence caller-trusted |
| CH-4 | Critical | FIXED | Losing futures close now posts a balanced `futuresSettlementEntries` posting |
| CH-5 | Critical | FIXED | Night forced liquidation uses the same balanced helper; loss beyond margin becomes payable |
| CH-1 | High | FIXED | `coop_capital_call` and Night settlement both credit `equityCents`; NAV drops only by haircut |
| CH-6 | High | FIXED (with new CH-12) | `settle_negotiated_sale` consumes lot, posts cash, ignores caller price |
| CH-7 | High | FIXED | Forward settlement applies reputation price/terms multipliers and records sale reputation |
| CH-2 | Medium | FIXED | `record_coop_failure` makes failure reachable; write-down clears stale ledger asset |
| CH-3 | Medium | FIXED | `schedule_coop_capital_call` makes scheduled calls and payables reachable |
| CH-9 | Medium | PARTLY FIXED | Roll/cancel tools are real; `place_limit_order` reports `fillSimulated:false`; force-majeure broken (CH-14) |
| CH-8 | Medium | still-open | Market-report steps still require `manage_markets enable` opt-in |
| CH-10 | Medium | still-open | No co-op/reputation/market-report view in observation, no co-op levers, empty shared market |
| CH-6b | Low | still-open | `fairPriceCents` must be resent on every negotiation offer |
| CH-7b | Low | still-open | Counter quotes hardcode `seed:'negotiation'` |
| CH-15 | Low | still-open | `optionMarginCallCents` has no callers |
| CH-11 | Info | verified clean | No duplicate registration/shadowing in `advanced-systems.ts` |
| CH-16 | High (design) | still-open | Reference year loses ~$50k/yr on all seeds; no profitability floor |

`PARTLY FIXED` is shown where the v1 finding split into a fixed part and a new defect; the table's Status column otherwise uses FIXED / still-open.

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Reads, shared market, market-report calendar/bid, profit levers, observation gaps |
| [stage-2-co-op.md](stage-2-co-op.md) | Join, equity valuation, direct/scheduled capital calls, patronage, failure, leave |
| [stage-3-forward-contracts.md](stage-3-forward-contracts.md) | Sign/HTA/basis/min-price, settlement, shortfall, collections, roll/cancel, limit orders, CH-13 |
| [stage-4-options-futures.md](stage-4-options-futures.md) | Option premium/exercise/margin, futures margin/P&L, forced liquidation, CH-4/CH-5 |
| [stage-5-negotiation.md](stage-5-negotiation.md) | Session/rounds/reservation, `settle_negotiated_sale`, CH-6/CH-6b/CH-7b, CH-12 |
| [stage-6-reputation.md](stage-6-reputation.md) | Score recording, live price/terms multipliers, standing/blacklist split |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed cash/NAV ledger of the whole loop, calibration blocker, full-loop verdict |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked v1 status + new findings with exact file/symbol fixes |

## Severity legend

- **Critical** — crashes a run, mints money from caller input, or makes a headline action unusable exactly when it matters.
- **High** — blocks or materially misleads a competent agent trying to profit through marketing.
- **Medium** — survivable but value-destroying, opt-in/undiscoverable, or a dead/partial seam.
- **Low** — deterministic but inconsistent detail that costs rounds or violates stated design.
- **Design** — intentional mechanic that requires specific agent knowledge or external data to become profitable.
- **Info** — explicitly requested check that came back clean.
