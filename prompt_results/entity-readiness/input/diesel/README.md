# Diesel (`diesel`) - entity readiness audit

Fixed evidence setup: seed **42**, current ruleset (`realism_v1`), opening scenario **standard diversified farm**, horizon **365 days**. Runtime **not re-probed**; all claims are source-derived unless labelled.

## Overall verdict: **Partially functional**

- **Technical support: Partial.** The catalog row, the shared catalog/shock/macro quote, volume-based bulk tiers, the yard-tank cap, the delivery order with a unique lot id, and the active-only shock expiry are all present and live. Two tank defects and two pricing-basis defects remain: a full-tank winter "swap" consumes and charges for litres without adding any, a fractional tank level can make the delivery pricing throw a harness error, an overfill request is silently truncated instead of rejected, and internal burn is priced with the delivery fee plus a bulk tier.
- **Economic result: Not evidenced.** The diesel row is `low` confidence and no fixed-seed season was run.

## Index

| File | Stage |
| --- | --- |
| [stage-01-catalog-identity.md](./stage-01-catalog-identity.md) | 1 catalog identity |
| [stage-02-delivery-pricing.md](./stage-02-delivery-pricing.md) | 2 delivery pricing |
| [stage-03-tank-bound.md](./stage-03-tank-bound.md) | 3 tank bound |
| [stage-04-burn-authority.md](./stage-04-burn-authority.md) | 4 burn authority |
| [stage-05-shock-behaviour.md](./stage-05-shock-behaviour.md) | 5 shock behaviour |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](./verification.md) | Evidence classes, queries, and what was not verified |

## Headline findings

| ID | Severity | Finding |
| --- | --- | --- |
| D-01 | High | A caller-requested winter grade on a full tank consumes yard litres (or charges cash) but leaves the tank at capacity, so the fuel vanishes. |
| D-02 | High | A fractional machine-tank level makes the delivery shortfall fractional, and `fuelDeliveryCostCents` throws on non-integer litres - a normal refuel becomes a harness error. |
| D-03 | Medium | Requesting more litres than the tank can hold is silently truncated (`refuelTank` without `withResult`), never `TANK_OVERFILL`; only a zero-space tank returns `TANK_FULL`. |
| D-04 | Medium | Burn expense uses `deliveredFuelPriceCentsPerL` (15c/L delivery fee plus bulk tier) instead of the shared `dieselQuoteCentsPerL`, so consumption is discounted as if it were a delivery. |
| D-05 | Low | The catalog `quote_adjustments` (yard delivery 15c/L, pump 20c/L) are schema-accepted but never read; the engine hard-codes the same numbers. |
| D-06 | Low | Economics not attributable: `low` confidence provenance and no fixed-seed season. |

Counts: 0 Critical / 2 High / 2 Medium / 2 Low, all **source-verified** except D-06's economic claim (**needs-runtime**).
