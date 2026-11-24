# Stage 4 — Delivery (v4)

**Fixed since v3 (F-01).** Scheduled fuel ids are now run-unique via `uniqueNoticeId` (`src/farmbench/tools/registry/machinery-logistics.ts:537-539,764`), so two refuel orders in one phase no longer collide on `FUEL-<machine>-<tick>` and crash the next tick's `assertUnique`. Delivery still settles into a real inventory lot with a balanced posting and notice (`:541-568`).

**Still-open.** F-07: affordability uses undiscounted `litres × (DIESEL + FEE)` (`:534`) while the charge is `fuelDeliveryCostCents(litres)` (`:535`). F-08: no `deliveryDay` argument; `nextMorning` (`:479,529`) always picks day+1. Source-verified, runtime not re-probed.

**Fix.** Use the actual charge in the funds check and add an optional bounded `deliveryDay`; see `findings-and-fixes.md#F-07/#F-08`.
