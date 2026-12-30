# Prepaid information subscriptions — individual-entity audit

Source-only readiness audit for the four prepaid information feeds in
`SUBSCRIPTION_CATALOG`, re-derived from the current tree on 2026-12-29 for
`prompts/plan-prompt/sensor-06-prepaid-subscription-feeds.md`.

## Overall verdict

**Partially functional** — all four feeds are live, catalog-owned,
coverage-scoped and wired through one purchase tool, one read tool and one
advice path. The entity is not fully functional because several stage-5
recovery/observation gaps and one misleading coverage readout remain, and no
runtime dispatcher probe was executed in this pass.

- **Technical support:** source-verified and largely complete (purchase,
  term, coverage-scoped fidelity, covered lag/fee, expiry filtering, Night
  delivery, invariants, observation). One Medium observation defect and seven
  Low-severity defects are open.
- **Economic result:** not runtime-probed. No fixed-seed 365-day run was
  executed; economic viability of buying a feed is not asserted here.

## Fixed parameters recorded for this audit

| Parameter | Value |
|---|---|
| Seed | `audit-prepaid-06` |
| Ruleset | `realism_v1` |
| Opening scenario | `buildStartingState(catalog)` standard opening (`farm-year-1y`-style 365-day horizon) |
| Horizon | 365 days (four-phase clock) |
| Evidence classes used | `source-verified` (primary); `committed-artifact` for test expectations only |

Runtime behavior was **not re-probed**: no `bun test`, no full check chain and
no live model/provider run was executed. No dispatcher probe was authorized.

## Stage results

| Stage | Result | Key evidence |
|---|---|---|
| 1. Catalog identity | Source-verified functional | `SUBSCRIPTION_CATALOG` has id/price/term/coverage for all four feeds; `subscribe` schema is closed and rejects caller fidelity |
| 2. Purchase and term | Source-verified functional, one Low cap finding | `subscribe` debits `professional_fees` / credits `cash`, stores one record; `ALREADY_ACTIVE`/`UNKNOWN_ID` fail safely |
| 3. Coverage-scoped benefit | Source-verified functional, one Medium observation finding | `adviceSubscriptionMultiplier` matches `coveredSourceIds` + kind; uncovered sources return 1 |
| 4. Lag and visit cost | Source-verified functional, one Low publication finding | `advisedLagDays` max reduction, `advisedVisitCostCents` waives covered fee, both gate the staged signal and ledger |
| 5. Expiry and recurrence | Partially functional, two Low findings | expiry filtered by `activeSubscriptions`; no expiry notice; expired records hidden by `get_subscriptions` |

## Files

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-catalog-identity.md](stage-1-catalog-identity.md)
- [stage-2-purchase-and-term.md](stage-2-purchase-and-term.md)
- [stage-3-coverage-scoped-benefit.md](stage-3-coverage-scoped-benefit.md)
- [stage-4-lag-and-visit-cost.md](stage-4-lag-and-visit-cost.md)
- [stage-5-expiry-and-recurrence.md](stage-5-expiry-and-recurrence.md)

