# Contract and derivatives marketer — agentic readiness audit (v4)

## Scope

Fresh re-analysis of whether an AI agent can run a 365-day FarmBench season through the public tool surface using one narrow strategy: elevator price-locking (forward/HTA/basis/min-price/deferred-pay contracts, rolls/cancellations, shortfall and buyer-default handling, receivables collection, options and futures as pure hedges, marketing plans). Co-op membership/patronage, crop production depth, livestock, processing, home life and succession are out of scope except where a marketing decision changes them. In scope: all seven stages in prompt §3.

## Method

- Read all non-test `lat.md/*.md` docs plus root `README.md` (focus: `lat.md/marketing-channels`, `lat.md/enterprise-economics`, `lat.md/events-markets`, `lat.md/finance`, `lat.md/tool-domains`, `lat.md/tool-catalog`, `lat.md/invariants`, `lat.md/scoring`, `lat.md/tools`, `lat.md/agent-readiness`).
- Consulted v1/v2 (none for this scenario), the v3 folder (`agent-readiness-v3/contract-derivatives-marketer-farmer/README.md`, `findings-and-fixes.md` + stage docs), `CHANGELOG.md`, and `lat.md/agent-readiness.md` (V2, Post-v2/Final, V3 sweep, V3 findings remediation).
- Re-derived every v3 finding (CDM-01…CDM-19) against current source by opening cited `src/...` files. Baseline read directly. **v3 fixed-seed probes were NOT re-run in v4 (source-verified, runtime not re-probed)**; probe-derived numbers are historical.

## Fresh bottom line

The price-locking tech tree remains **end-to-end functional**, and the v3 FIXED set (CDM-01…CDM-10) is still present. Post-v3, **CDM-12 (calibrated fee bands), CDM-14 (shortfall notice) and CDM-15 (baseline lever relevance) are FIXED; CDM-11 is only partial** (published flags verified bidirectionally but seed 1 unprofitable): min-price premium/service and shortfall cancellation fees call the calibrated helpers (`marketing-contracts.ts:516,1312`), fee bands are published in `observe-views.ts:702,712`, the seller shortfall emits a `CONTRACT_DEFAULT` notice (`:1150-1167`), and marketing levers now carry non-zero baseline relevance (`profit-opportunities.ts:619-623`). Still open: no price-forecast scoring (CDM-13), plan schema omits crops (CDM-17), no variant/fee-band read tool (CDM-19), force-majeure fictional delivery (CDM-16), and cancel-without-default-markers (CDM-18). No new regressions found.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| CDM-11 | High (design) | still-open (partial) | Published flags verified bidirectionally; seed 1 unprofitable, no marketing band. |
| CDM-12 | Medium | FIXED (residual) | Calibrated fee bands now drive min-price/shortfall and appear in observation. |
| CDM-13 | Medium | still-open | `submit_forecast` is weather-only; no price-forecast scoring. |
| CDM-17 | Medium | still-open | `record_marketing_plan` provider schema omits `crops`/`targets`. |
| CDM-14 | Low | FIXED | Seller shortfall now emits a `CONTRACT_DEFAULT` notice. |
| CDM-15 | Low | FIXED (residual) | Marketing levers now have baseline relevance; four-item appearance not re-probed. |
| CDM-19 | Low | still-open | `get_market_offers` still omits variants/fee bands. |
| CDM-16 | Low | still-open | Force-majeure relief still books a fictional delivery. |
| CDM-18 | Low | still-open | Cancel marks `defaulted` without real default markers. |
| CDM-01…10 | High→Info | FIXED | Prior global remediation items re-confirmed present in current source. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Reads, offers, pricing variants, margin, report calendar, levers |
| [stage-2-locking-price.md](stage-2-locking-price.md) | Engine-priced forward/HTA/basis/min-price/deferred-pay, premiums, fee bands |
| [stage-3-living-with-contracts.md](stage-3-living-with-contracts.md) | Rolls, cancellations, shortfalls, force majeure, default markers |
| [stage-4-collection.md](stage-4-collection.md) | Deferred-pay settlement, buyer-default haircut, delayed collections |
| [stage-5-options-hedge.md](stage-5-options-hedge.md) | Options premium/intrinsic/time value/exercise/margin, futures, negotiation |
| [stage-6-plans-and-forecasts.md](stage-6-plans-and-forecasts.md) | Marketing-plan records and forecast scoring |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed cash/NAV ledger, calibration blocker, verdict |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, exact fixes, closed v3 items |

## Severity legend

- **Critical** — crashes a run, mints caller money, or makes a headline action unusable.
- **High** — blocks or materially misleads a competent marketing agent.
- **Medium** — survivable but value-destroying, opt-in/undiscoverable or a dead seam.
- **Low** — deterministic detail that costs rounds or violates stated design.
- **FIXED / still-open** — v3 status re-derived against current source; "residual" noted where some wiring landed.
