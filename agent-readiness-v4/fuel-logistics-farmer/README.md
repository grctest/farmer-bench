# Fuel-logistics farmer — agentic readiness audit (v4)

Fresh current-state re-analysis of scenario 82 (`prompts/82-fuel-logistics-farmer.md`): can an AI agent run a fuel-quartermaster strategy — buy bulk on discount tiers, keep the yard tank above reserve, time delivery and price weight uplift on burn — end-to-end over a 365-day season?

## Scope

- In scope: orientation, bulk tiers, yard tank, delivery, burn accounting, shock cover, profit (prompt §3); the named §4 symbols in `machinery.ts`, `supply-shocks.ts`, scheduler capacity/cost paths, `tools/registry/machinery.ts`/`machinery-logistics.ts`, `observe.ts#buildObservation`.
- Out of scope: machine repair, work scheduling, non-fuel input purchasing and marketing except where a fuel decision changes them.

## Method

1. Read `prompts/82-fuel-logistics-farmer.md` in full; read `agent-readiness-v3/fuel-logistics-farmer/` README + findings + all seven stage docs. v1/v2 have no scenario folder; related `input-bulk-buyer-farmer` fuel findings were consulted only for reference. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation); the post-v3 "fuel" claim was re-verified.
2. Re-opened every cited `src/...` file and confirmed each symbol/line against the current tree, including the minified fallback schema JSON and the reference baseline.
3. No runtime probe was run for this scenario (the shared filesystem has intermittently returned EIO to Bun); all findings are **source-verified, runtime not re-probed**. No probe result is fabricated.

## Fresh bottom line

The fuel tree is **safer and better priced than at v3**. Confirmed **FIXED since v3**: F-01 (scheduled fuel ids are run-unique via `uniqueNoticeId`, so two orders in one tick no longer crash), F-03 (supply-shock price multiplier now applies to scheduler burn cost and `fuel_delivery` rationing now applies), F-11 (`refuelTank` is now called from both fill paths). **PARTIAL**: F-02 (bulk tiers and shock now reach the dominant per-hour fuel cost, but the scheduler still posts `fuel`/`cash` rather than crediting an inventory asset), F-04 (the reserve constant is now consumed in burn and exposed in tool data, though no dedicated low-reserve alert), F-10 (floor enforced, 2/3 seeds profitable).

Genuinely **still-open**: F-05 (no fuel view in observation), F-06 (dry-tank stall has no recovery hint), F-07 (funds check uses gross while the debit uses the discounted charge), F-08 (no delivery-day argument), F-09 (hardcoded 120c/L ignores the catalog). No REGRESSED defects. Verdict: bulk/shock discipline now changes real fuel cost and cannot crash the run; the remaining gaps are observability and pricing consistency.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-01 | Critical | FIXED | Fuel delivery ids run-unique; multi-order-in-a-tick crash closed. |
| F-02 | High | PARTIAL | Bulk tier + shock now price burn; cost track still `fuel`/`cash`, not inventory-credited. |
| F-03 | High | FIXED | Shock price multiplier on burn and rationing on `fuel_delivery` now live. |
| F-04 | Medium | PARTIAL | Reserve floor consumed in burn and exposed; no dedicated low-reserve alert. |
| F-05 | Medium | still-open | No tank/burn/shock view in observation. |
| F-06 | Medium | still-open | Dry-tank pause has no `refuel`-then-activate recovery hint. |
| F-07 | Low | still-open | Funds check uses gross; actual charge is discounted. |
| F-08 | Low | still-open | No delivery-day argument; yard orders always arrive next morning. |
| F-09 | Low | still-open | Hardcoded 120c/L ignores catalog base/macro/quote. |
| F-10 | INFO | PARTIAL | Floor enforced, 2/3 profitable; seed 1 negative, profit not fuel-driven. |
| F-11 | Low | FIXED | `refuelTank` helper now called from both fill paths. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Tank levels, burn rates, demand visibility |
| [stage-2-bulk-tiers.md](stage-2-bulk-tiers.md) | Bulk discount tiers and tier breaks |
| [stage-3-yard-tank.md](stage-3-yard-tank.md) | Capacity, reserve floors, refill timing |
| [stage-4-delivery.md](stage-4-delivery.md) | Delivery cost, stockout risk, run-unique ids |
| [stage-5-burn-accounting.md](stage-5-burn-accounting.md) | Per-operation burn, weight uplift, ledger posting |
| [stage-6-shock-cover.md](stage-6-shock-cover.md) | Supply-shock price and rationing effects |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed economics of bulk discipline |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — crashes the run or blocks the core loop.
- **High** — mechanic is mispriced/cosmetic; the persona's edge cannot change the outcome.
- **Medium** — material information/control gap or an unimplemented guarantee.
- **Low** — inconsistency or unexpressible nuance.
- **INFO** — context finding, no defect claimed.
- Status: **FIXED** verified closed; **PARTIAL** improvement with residual; **still-open** re-confirmed; **NEW**/**REGRESSED** none for this scenario.
