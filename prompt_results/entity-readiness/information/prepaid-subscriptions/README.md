# Prepaid information subscriptions — individual-entity audit

Source-only readiness audit for the four prepaid information feeds in
`SUBSCRIPTION_CATALOG`, re-derived from the current tree on 2026-12-29 for
`prompts/plan-prompt/sensor-06-prepaid-subscription-feeds.md`.

## Overall verdict

**Implemented and verified (2026-01-01)** — all four feeds are live,
catalog-owned, coverage-scoped and wired through one purchase tool, one read
tool and one advice path. The eight findings raised by the 2026-12-29
source-only audit (one Medium, seven Low) are now fixed in the engine,
registry, invariant, observation and alert surfaces and are covered by
regression tests that were run (`runtime-probed`; see `verification.md`).

- **Technical support:** enforced end to end — catalog identity, purchase and
  term, coverage-scoped fidelity, covered lag/fee, expiry filtering and
  alerting, cancellation, invariants and observation. `get_advice` reports
  coverage from the paid coverage authority; `get_subscriptions` publishes
  expired/cancelled records; the subscription invariant pins `startedAt` and
  the purchased term; the dead `MAX_SUBSCRIPTIONS` guard is gone; the
  `advisory_desk` benefit is documented as lag + fidelity; the observation's
  offer projection is per-source, not combined noise; cancellation ends
  coverage the same day; and retained reads keep the cost/lag they charged.
- **Economic result:** not runtime-probed with a fixed-seed 365-day run;
  economic viability of buying a feed is not asserted here. The runtime
  evidence is limited to the targeted regression tests named below.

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


## Post-implementation status (2026-01-01)

The audit above is preserved as the 2026-12-29 baseline. After the fixes, every
stage is functional and every finding is closed:

| Stage | Status after fixes |
|---|---|
| 1. Catalog identity | Functional; F-03 invariant now pins `startedAt` and the purchased term |
| 2. Purchase and term | Functional; F-04 dead cap removed (catalog + `ALREADY_ACTIVE` is the cap), F-07 cancellation takes effect the same day |
| 3. Coverage-scoped benefit | Functional; F-01 `coveredBySubscription` uses paid coverage, F-05 `advisory_desk` benefit documented, F-06 offer projection is coverage-scoped |
| 4. Lag and visit cost | Functional; F-08 retained reads keep persisted charged cost and delivered lag |
| 5. Expiry and recurrence | Functional; F-02 expired/cancelled list in `get_subscriptions`, `info.expiredSubscriptionIds` and one `subscribe` alert |

Full per-finding evidence is in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-01-01)
and the commands run are in [verification.md](verification.md).
