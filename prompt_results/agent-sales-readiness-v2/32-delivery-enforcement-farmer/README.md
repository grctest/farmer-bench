# 32 - Delivery enforcement farmer

Sales/valuation audit of the delivery-enforcement lens: **does a run-level seam turn spot sales into delivery-required, or do default runs silently settle direct?**

## Overall verdict

**Functional with material defects** - source-verified; no runtime probe was run in this batch.

- The seam exists and is documented as escalate-only: `deliveryEnforcementEnabled` returns true for the standard config and cannot be turned off by a caller (`src/farmbench/engine/market-system.ts:273-304`), and `sell_spot` refuses an undelivered lot with `DELIVERY_REQUIRED` and can book a haul instead (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:342-368`).
- But `sell_spot` does not use that function to decide. It first checks a private `hasDeliveryInfrastructure` and, when that is false, forces `enforceDelivery = false` (`markets-tool-sell-spot.ts:288-293`, `:85-105`). The default opening state has no `elevator` and a `standard` config id, so the default `--seed 1` run **does settle direct** and `scheduleHaul: true` is silently ignored - exactly the suspected seam.
- Once a lot is delivered, `sell_spot` can settle it directly, so `settle_elevator` is not the only settlement path when enforcement is on (`tests/unit/engine/physical-delivery-hauling.test.ts:83-104` records this; read, not run).
- Totals: **1 High, 5 Medium, 3 Low, 0 Critical**. See [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| Stage (prompt section 3) | Document |
| --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) |
| 2 Flag source | [stage-02-flag-source.md](stage-02-flag-source.md) |
| 3 Sell branches | [stage-03-sell-branches.md](stage-03-sell-branches.md) |
| 4 Booking dependency | [stage-04-booking-dependency.md](stage-04-booking-dependency.md) |
| 5 Settlement path | [stage-05-settlement-path.md](stage-05-settlement-path.md) |
| 6 Default-run probe | [stage-06-default-run.md](stage-06-default-run.md) |
| 7 Evidence | [stage-07-evidence.md](stage-07-evidence.md) |
| 8 Settlement and evidence | [stage-08-settlement-and-evidence.md](stage-08-settlement-and-evidence.md) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings with exact file/symbol fixes.
- [verification.md](verification.md) - evidence classes, checked-in artifacts, documents read and batch limitations.

## Fixed evidence setup

The prompt asks for two fixed-seed runs (default and enforcement-enabled) and a probe. This batch's rules forbid running the app, dispatcher probes, tests or a live model provider, so **no run was made and no runtime result is claimed**. Every finding is source-verified or cites a checked-in artifact. Seed 1 is the intended reproduction seed (`docs/reference/scripted-year-baseline.json`, `scenarioSeed: 1`). See [verification.md](verification.md).
