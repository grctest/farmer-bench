# Stage 2 — Grain carts

**Gate verdict: partial.** A cart assignment is a persisted record with a starvation estimate, surfaced as an observation alert. Nothing consumes it: no scheduler throughput or yield caller, no activation path, and the capacity is caller-authored rather than tied to a real machine.

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| Public tool/schema | `manage_harvest action=cart` (`src/farmbench/tools/registry/harvest-logistics.ts:35-52`); provider schema admits `cartId`, `cart_id`, `cartCapacityBu`, `orderId`, `order_id` (`docs/reference/tools/field-work-31.json:161-169`, `:868-871`) | source-verified / committed-artifact |
| Registration/availability | `field_work`, phase `M/A/E` (`harvest-logistics.ts:26-28`), entry order 115.1 spread at `tools/registry.ts:138` | source-verified |
| Handler | switch `cart` → `assignGrainCart` (`engine/harvest-logistics.ts:80`) | source-verified |
| Required order | `orderId` must name an existing work order or `NOT_FOUND` (`harvest-logistics.ts:86-87`) | source-verified |
| Capacity source | `cartCapacityBu` is a caller number defaulting to `CART_CAPACITY_BU` 250 (`harvest-logistics.ts:84`; tool `:38`); no machine id lookup, no cart inventory | source-verified |
| Starvation estimate | `1 − cartCapacityBu / COMBINE_THROUGHPUT_BU_H(900)`, clamped (`harvest-logistics.ts:95-98`) | source-verified |
| Duplicates | None prevented: the same `cartId` can be assigned to many orders and one order can hold many carts; only the record id (`CART-<orderId>`) is uniquified (`:99-105`) | source-verified |
| Caps/expiry | 12 assignments (`:92-94`), invariant-checked (`engine/state/invariants-extra.ts:1028-1047`); no removal or year expiry path in the module | source-verified |
| Production caller | None: `harvestLogisticsAlerts` is called only by `observe-views.ts:3413` and the status tool (`harvest-logistics.ts:123`); no scheduler/yield caller of cart records | source-verified |
| Observation/alert | `harvestLogisticsAlerts` flags `starvationRisk > 0.5` as a medium `event` (`engine/harvest-logistics.ts:227-241`); the default 250-bu cart yields 0.722, so every default assignment alerts | source-verified |
| Ledger/NAV | No posting (`costCents: 0`) | source-verified |
| Gate verdict | Partial — V33-01, V33-04 | source-verified |

## Findings in this stage

- **V33-01 (High)**: starvation is alert-only. No production caller changes throughput, yield or scheduling from a cart record, so the advertised coordination lever is dead beyond an observation.
- **V33-04 (Medium)**: cart capacity and identity are caller-authored (`cartCapacityBu` free number, `cartId` free string), duplicate assignments are allowed, and records never expire, so the 12-record cap is permanent across years.
- **V33-08 (Low)**: the default cart size always trips the medium starvation alert, making the signal noise.
