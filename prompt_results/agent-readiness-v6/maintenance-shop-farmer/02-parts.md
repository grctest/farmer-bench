# Stage 2 - Parts

Persona orders consumable parts ahead of need and relies on the published lead time to plan. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Value | Class |
| --- | --- | --- |
| Action | `manage_shop action=order partId=... quantity=...` (aliases `verb`, `part_id`) | source-verified |
| Handler | `src/farmbench/tools/registry/shop.ts:59-70` | source-verified |
| Engine | `src/farmbench/engine/shop.ts#orderParts` (`156-211`), `#onHandParts` (`214-221`), `#SHOP_PARTS` (`23-29`) | source-verified |
| Schema | provider-visible key `part_id` only; `quantity` is dropped from the provider schema but accepted by the dispatch schema (MSH-13) | source-verified |

Published parts (`SHOP_PARTS`, `shop.ts:23-29`): oil filter 2,500c / 2 d; drive belt 4,000c / 3 d; hydraulic hose 3,200c / 2 d; bearing 5,500c / 5 d; shear pin 800c / 1 d.

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | part ids are a closed literal table; unknown id returns `UNKNOWN_PRODUCT` | pass | `SHOP_PARTS`, `orderParts` (`162-164`) | source-verified |
| Exposed | `quantity` expressible by the provider | **fail** - only in dispatch schema (MSH-13) | `mutationToolArgKeys` | source-verified |
| Reachable | cash check before any write; opening cash covers a first small order | pass | `orderParts` (`176-179`) | source-verified |
| Executed | integer quantity floor, ledger debit posted, line persisted | pass | `orderParts` (`165-210`), `pay` (`134-153`) | source-verified |
| Effective | on-hand gating excludes in-transit arrivals | pass | `onHandParts` (`214-221`) | source-verified |
| Effective | lead time is per order | **fail** - a reorder reuses the first order's arrival date (MSH-02) | `orderParts` (`186-202`) | source-verified |
| Observable | `status` returns parts lines; `due`/observation do not publish ETAs | partial - ETA only via `status` | `shopToolEntries` (`113-127`) | source-verified |
| Settled | one balanced parts debit per accepted order; identical repeat calls are idempotent at the dispatcher | pass | `pay`, `dispatcher.ts#idempotencyKey` (`901-919`) | source-verified |
| Durable | line merges by `partId`, invariant requires unique part ids and non-negative quantity | pass | `invariants-extra.ts:1188-1209` | source-verified |

## Trace

1. **Boundary.** `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:286-351`) compiles the dispatch schema for `manage_shop` (`registry.ts:825-846`) and accepts `part_id`/`partId`, `quantity`, `machine_id`/`machineId` because `VALIDATION_ARG_KEYS` is broad (`registry.ts:596-611`). `normalizeToolArgKeys` (`registry-types.ts:358-406`) mirrors `part_id -> partId` but never overwrites an explicit camelCase value and never deletes the original.
2. **Handler.** `stringArgAny(input,'partId','part_id')` and `numberArg(input,'quantity',1)` (`registry/shop.ts:60-61`) - an omitted quantity silently becomes **1**.
3. **Engine.** `orderParts` rejects a non-finite or sub-1 quantity, enforces `MAX_PARTS_LINES` (12) for a new line, computes `costCents = cost * floor(quantity)`, refuses insufficient cash, then merges the order into the existing line by `partId` (`shop.ts:162-211`).
4. **Ledger.** `pay` posts `repairs` debit / `cash` credit and resets `finance.cashCents` from `accountBalanceCents(ledger,'cash')` (`shop.ts:134-153`).
5. **Persistence.** `withShop` writes `extendedSystems.shop`; `shopFor` clamps `bayHours` to `0..64` on every read (`shop.ts:92-105`).
6. **Arrival.** `onHandParts` treats a line as on hand when `arrivesYearIndex*365 + arrivesDay <= clock.yearIndex*365 + clock.day`; `addInfoDays` (`info-state.ts:307-316`) wraps the 365-day year correctly (`shop.ts:182-185,214-221`).
7. **Invariants / NAV.** No NAV effect: purchased parts are expensed to `repairs` and are not an inventory asset (they live only in `extendedSystems.shop.parts`). Invariants only bound count/quantity.

## Findings

- **MSH-02 (Medium)** - re-ordering merges into the existing line and keeps its old arrival date (`line.arrivesDay ?? arrival.day`, `shop.ts:192-193`). After the first delivery, every later order is immediately on hand; while the first is in transit, later orders arrive on the earlier date. The 1-5 day lead time is not applied per order.
- **MSH-13 (High)** - the provider-visible schema does not declare `quantity`, so a schema-conforming agent can only ever order one unit per call.
- **MSH-22 (Low)** - see [01-orientation.md](./01-orientation.md): infrastructure due-day comparison ignores the year index.
