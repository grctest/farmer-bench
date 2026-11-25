# Fuel-logistics farmer — agent readiness v6

## Overall verdict

**Partially functional.** Bulk tiers, refuel, delivery, reserve draw, dry-order pause and supply shocks are live and state-driven. Purchase price and work-order burn price are computed by two different formulas, and there is no consolidated fuel/shock observation view. Economic viability is **Not verifiable** in a source-only audit.

- **Technical support:** Partially functional. All fuel tools and Night consumers are wired; quote parity between purchase and burn is broken and recovery/observation are thin.
- **Economic viability:** Not verifiable. No fixed-seed tier/delivery-versus-stockout comparison was run; fuel buys are NAV-neutral cash↔inventory.

## Scope

Fuel supply: bulk tier buys, yard reserve, next-morning delivery, machine burn, weight uplift and shock cover. Out of scope: machine repair, work scheduling, non-fuel inputs, marketing, home life and succession.

## Method and evidence

Source-only trace of prompt 82 through non-test `lat.md/` docs (`machinery-labor.md`, `scheduler.md`, `events-markets.md`, `environmental-systems.md`, `land-water.md`, `finance.md`, `finance-night.md`, `enterprise-economics.md`, `scoring.md`, `tool-catalog.md`, `tool-plumbing.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`), root `README.md`/`CHANGELOG.md`, then current `src/`. Prior v4 material was read only after current-source analysis as a lead. No tests, check chain, CLI, scripts, probes or providers were run. Evidence labels: **source-verified** plus **historical** lead only.

## Severity counts

Critical 0 · High 1 · Medium 2 · Low 2.

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Bulk tiers and purchase | Functional | [stage-2-bulk-tiers-and-purchase.md](stage-2-bulk-tiers-and-purchase.md) |
| 3 | Yard and machine reserves | Functional | [stage-3-yard-and-machine-reserves.md](stage-3-yard-and-machine-reserves.md) |
| 4 | Delivery | Functional | [stage-4-delivery.md](stage-4-delivery.md) |
| 5 | Burn accounting | Partially functional | [stage-5-burn-accounting.md](stage-5-burn-accounting.md) |
| 6 | Shock cover | Functional | [stage-6-shock-cover.md](stage-6-shock-cover.md) |
| 7 | Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

- F-82-1 (High): scheduler burn price uses `DIESEL_PRICE_CENTS_PER_L + fee` with a shock multiplier, while `refuel` uses `dieselQuoteCentsPerL` (catalog base + shock + macro coupling); the two paths can disagree.
- F-82-2 (Medium): no consolidated fuel observation view for yard litres, incoming deliveries and forecast burn; the agent must join several tools.
- F-82-3 (Medium): dry-tank order pauses do not publish an alert naming `refuel` and `activate_work_order`.
- F-82-4 (Low): `refuel` has no `deliveryDay` argument; delivery is always next morning.
- F-82-5 (Low): no enforceable yard reserve floor exists; only the 5 L machine reserve is enforced.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
