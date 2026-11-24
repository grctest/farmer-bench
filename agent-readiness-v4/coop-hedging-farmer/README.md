# Co-op and price-hedging farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether an agent can run a 365-day season through price-risk management and collective marketing — co-op equity/calls/patronage, forward/HTA/basis/min-price contracts, options, futures, negotiation, counterparty reputation and market-report timing — on the public tool surface. v4 re-derives every v3 finding against the current tree; v2/v3 were consulted and their proposed fixes re-verified against source, not copied.

## Scope

- In scope: four-phase/365-day clock; co-op join/equity/calls/failure/leave; forward family and collections; option premium/intrinsic/time value/exercise/margin; futures margin/P&L/liquidation; negotiation rounds/settlement; reputation; market-report calendar/bid; NAV/cash settlement.
- Out of scope: production agronomy/husbandry beyond a sellable lot, home life/succession, deep machinery/labor hierarchies (`prompts/21-coop-hedging-farmer.md` §5).

## Method

1. Read `prompts/21-coop-hedging-farmer.md`, the v3 folder fully, v2 for reference, `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation).
2. Re-opened every cited `src/...` file and confirmed the current symbol/line; every citation below was checked against the current file.
3. **Runtime limit:** no new fixed-seed probe was run in this pass. Findings marked "source-verified, runtime not re-probed" rely on current source plus regenerated artifacts; no probe result is fabricated.

## Fresh bottom line

**The co-op/hedging tech tree remains end-to-end functional; two more v3 findings are closed and CH-16 is downgraded.** CH-16 is only **PARTIAL** at benchmark level — the baseline is 2/3 profitable (seed 1 `profitable: false` at −478,835¢, seeds 2–3 +945,707/+1,469,650¢; `docs/reference/scripted-year-baseline.json:16-44`). `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts:13`) only sets the published-flag threshold; `:40-55` fails closed when a flag disagrees with recomputed profit, so an honestly flagged unprofitable seed 1 is allowed. `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks, and no co-op-specific band exists. CH-10 is **FIXED** — a competitor catalog is now shipped (`src/farmbench/catalog/data/competitors/competitors.json`) and loaded into the standard bundle (`src/farmbench/catalog/loader.ts:316,362`), and the dispatcher seeds the competitor arena when it is present (`src/farmbench/runner/dispatcher.ts:401-404`), so `get_shared_market` is no longer structurally empty. CH-17 is **FIXED** — coop/hedge levers now get a non-zero baseline relevance (`return coopActive ? 25 : 5`, `src/farmbench/engine/profit-opportunities.ts:623`), so they can surface on a fresh farm.

All three v2 Criticals stay FIXED (CH-12 negotiated-price mint, CH-13 HTA/basis invariant, CH-14 force-majeure state) along with CH-4/5/1/6/7/2/3/9/8/6b/7b/15/11. **One v3 NEW remains:** CH-18 — granted force-majeure relief still books `status:'settled'` with `deliveredQuantity = contract.quantity` (`src/farmbench/tools/registry/advanced-systems.ts:1238-1254`), an accounting fiction with no separate `relieved` status. Caveat: the baseline is whole-farm scripted and only 2/3 profitable (seed 1 unprofitable), not a co-op-specific band. No REGRESSED defect was found.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| CH-16 | High (design) | still-open (partial) | Benchmark only 2/3 profitable (seed 1 unprofitable); flags verified bidirectionally; no co-op band. |
| CH-10 | Medium | FIXED | Competitor catalog shipped/loaded; `get_shared_market` no longer structurally empty. |
| CH-17 | Low | FIXED | Coop/hedge levers get baseline relevance 5 in the opportunity ranking. |
| CH-18 | Low | still-open | Force-majeure relief books a fictional delivery with no separate status/ledger. |
| CH-12 | Critical | FIXED | Negotiated sale no longer mints cash from caller `fairPriceCents`. |
| CH-13 | Critical | FIXED | HTA/basis/min-price stored as `type:'forward'` + `pricingVariant`. |
| CH-14 | Critical | FIXED | Force-majeure evidence state-derived; relief write state-valid. |
| CH-4/CH-5 | Critical | FIXED | Losing futures close and Night liquidation post balanced ledger entries. |
| CH-1/CH-6/CH-7 | High | FIXED | Capital calls credit equity; negotiated sale posts cash; reputation multipliers live. |
| CH-2/CH-3/CH-9/CH-8 | Medium | FIXED | Failure write-down, scheduled calls, roll/cancel/limit, market rhythm. |
| CH-6b/CH-7b/CH-15/CH-11 | Low/Info | FIXED | Persisted fair price/seed, option margin, no duplicate registration. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Reads, shared market, report calendar/bid, levers, observation views |
| [stage-2-co-op.md](stage-2-co-op.md) | Join, equity, calls, patronage, failure, leave, NAV/payables |
| [stage-3-forward-contracts.md](stage-3-forward-contracts.md) | Sign/HTA/basis/min-price, settlement, collections, roll/cancel, force majeure |
| [stage-4-options-futures.md](stage-4-options-futures.md) | Option value/exercise/margin, futures P&L/liquidation |
| [stage-5-negotiation.md](stage-5-negotiation.md) | Session/rounds/reservation, settlement band, duplicate check |
| [stage-6-reputation.md](stage-6-reputation.md) | Score recording, live price/terms multipliers |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed cash/NAV, calibration, verdict |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — crashes a run, mints money from caller input, or makes a headline action unusable.
- **High** — blocks or materially misleads a competent agent trying to profit through marketing.
- **Medium** — survivable but value-destroying, opt-in/undiscoverable, or dead/partial seam.
- **Low** — deterministic but inconsistent detail costing rounds or violating stated design.
- **Info / Design** — clean check / intentional mechanic needing external data.
- Status: **FIXED** verified closed; **still-open** re-confirmed present; **NEW**/**REGRESSED** first raised or re-broken in v4 (CH-18 is a carried v3 NEW, not a v4 NEW).
