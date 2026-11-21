# Agent-readiness audit: the input bulk-buyer farmer (v3)

Scope: whether a procurement-timer strategy (watch macro input prices, buy fuel/fertilizer/chemicals in bulk within stock caps, keep the yard tank and input sheds full through shocks) is exposed, reachable, and functional end-to-end over one fixed-seed 365-day season through the public tool surface. Application rates, grain marketing, and livestock are out of scope.

This is a fresh analysis (prompt 65; no v1/v2 folder exists). Findings are derived from the current source tree and seed-1 dispatcher probes, not copied from prior audits.

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md`, with special attention to `machinery-labor#Inputs and upkeep`, `machinery-labor#Fuel and logistics`, `events-markets#Supply shocks and competitors`, `finance#Ledger`, `information-programs#Advice and rumours`, `tool-domains#Schema fallbacks`, and `tool-catalog#Markets and logistics`.
2. Traced all seven section-3 stages against source symbols named in section 4: `input-market.ts`, `machinery.ts`, `supply-shocks.ts`, `credit.ts`, `finance/obligations-night.ts`, the inputs/fuel tool groups, and `observe.ts#buildObservation`.
3. Probed with fixed seed `1` via `createRun` -> `createSession` -> `invokeTool` (no live model provider). Probes covered opening state, tool availability, orientation reads, macro price movement over 60 simulated days, bulk input fills/discounts/supplier caps, yard-fuel discount tiers and capacity, obligations, and a full 1,460-tick year for three purchase policies.

## Fresh bottom line

What works now (verified, post-remediation state): bulk procurement is genuinely wired. `order_input` reaches real supplier pricing, macro-adjusted quotes, partial fills, forward delivery, and ledger settlement; bulk tiers (4/7/10% at 10/25/50 units) apply to co-op inputs; the yard-fuel path (`refuel` with no machine id) applies 2%/5% tiers, enforces the 2,000 L cap, and schedules next-morning delivery that settles into diesel inventory; machine burn draws down refueled tanks with weight uplift; `pendingInputs` surfaces undelivered orders.

What breaks now: the strategy's actual edge is inert. Supply shocks are gated behind the opt-in `realism_v1` ruleset, so a default 365-day run has no price shocks, rationing, or strikes. Yard bulk fuel uses a fixed 120c/L+15c/L price and never sees macro dips or shocks. The 5 L reserve floor is defined but unused. There is no carrying cost for held inputs or diesel, and bulk buys are prepaid rather than payables, so the payable wall never shows them. Consequently a full seed-1 year ends at the identical NAV whether the agent bulk-buys early, buys late, or never buys; timing is cosmetic, and every run still loses about $54k with no profitability floor.

Net verdict: the purchasing tech tree is exposed and functional as a bookkeeping pipeline, but the economic mechanisms that would make purchase timing profitable are missing or disabled in the default ruleset. Not agent-ready for this persona.

## Findings at a glance

| ID | Severity | Status | Summary |
| --- | --- | --- | --- |
| F-01 | HIGH | NEW | `get_input_market` is a caller-argument calculator, not a state-grounded input-price/stock observation (`markets.ts:1620`). |
| F-02 | MEDIUM | NEW | `buildObservation` has no input-price, stock-level, macro-move, or shock-warning fields (`observe.ts:643`). |
| F-03 | MEDIUM | NEW | Energy leg of macro coupling is always 0; `MACRO_COUPLING_BETAS.*.energy` is dead (`input-market.ts:36`, `:624`). |
| F-04 | HIGH | NEW | Yard/refuel bulk-fuel path uses fixed 120c+15c/L and bypasses macro/shock pricing (`machinery-logistics.ts:454`). |
| F-05 | MEDIUM | NEW | `FUEL_TANK_RESERVE_L` has no production caller; reserve floor never enforced (`machinery.ts:595`). |
| F-06 | LOW | NEW | `orderYardFuel` cash check uses undiscounted gross while the actual charge is discounted (`machinery-logistics.ts:552` vs `:476`). |
| F-07 | MEDIUM | NEW | Chemical and fuel suppliers carry no bulk-discount tiers; only `coop_standard` does (products `manifest.json`). |
| F-08 | LOW | NEW | Bulk thresholds (10/25/50 units) are trivial versus stock caps (fertilizer 1,000,000); caps never bind (`input-market.ts:234`). |
| F-09 | HIGH | NEW | Supply-shock system wired only for `realism_v1`; default standard run has none (`systems.ts:68-95`). |
| F-10 | HIGH | NEW | No carrying cost of input/diesel inventory in credit or finance; only a forced-liquidation haircut (`scoring.ts:325`). |
| F-11 | MEDIUM | NEW | Prepaid input/fuel orders excluded from `PAYABLE_SCHEDULED_KINDS`; no supplier credit terms (`obligations-night.ts:46`). |
| F-12 | LOW | NEW | `inputOrdersInTransitCents` is a published helper with no observation caller (`input-market.ts:965`). |
| F-13 | CRITICAL | still-open | Full-year seed-1 NAV is identical for early-bulk, late-buy, and no-buy; no profitability floor (`scoring.ts:419`). |

## Document map

- [Stage 1 - Orientation](stage-1-orientation.md)
- [Stage 2 - Macro pricing](stage-2-macro-pricing.md)
- [Stage 3 - Bulk fuel](stage-3-bulk-fuel.md)
- [Stage 4 - Bulk inputs](stage-4-bulk-inputs.md)
- [Stage 5 - Shocks](stage-5-shocks.md)
- [Stage 6 - Cash interplay](stage-6-cash-interplay.md)
- [Stage 7 - Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Severity legend

- CRITICAL: blocks the strategy's end-to-end purpose or makes the whole loop non-rewarding.
- HIGH: a central mechanic is inert, mispriced, or not grounded in state.
- MEDIUM: a mechanic is partially implemented, dead by default, or degraded.
- LOW: advisory, cosmetic, or a minor accounting inconsistency.

Status values: NEW = surfaced by this v3 audit; still-open = known open-by-design/external-data item confirmed current.
