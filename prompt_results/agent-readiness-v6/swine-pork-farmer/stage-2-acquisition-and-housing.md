# Stage 2 — Acquisition and housing

Stage verdict: **Fully functional by source**.

## Scope

`buy_livestock` for `swine`, `order_input` for feed/minerals, `create_housing`/`move_herd`.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `buy_livestock` for `swine`, `order_input` for feed/minerals, `create_housing`/`move_herd`. | source-verified |
| Reachable | `buy_livestock` (livestock.ts:99), `order_input` (inputs.ts), `create_housing`/`move_herd` (housing.ts). | source-verified |
| Executed | Registered once; per-species `HERD_CAPACITY_CAPS`; new herds get `PURCHASE_STARTER_RESERVE_DAYS` feed/water. | source-verified |
| Effective | Purchase posts cash/debit, creates unique herd id, writes arrival movement and standstill (`arrivalStandstill`). | source-verified |
| Observable/recoverable | New herd, reserves and standstill are observable. | source-verified |
| Settled/durable | Purchase capital/receivable posts once and enters NAV. | source-verified |
| Repeatable/economical | Buy breeder sows and a starter ration; assert unique ids, arrival standstill and positive cash reserve. / Buy above the species cap or on a full housing structure; assert a specific rejection with unchanged cash. | source-verified |

## Complete trace

- **Public tool / action and schema:** `buy_livestock` for `swine`, `order_input` for feed/minerals, `create_housing`/`move_herd`.
- **Registration and availability predicate:** `buy_livestock` (livestock.ts:99), `order_input` (inputs.ts), `create_housing`/`move_herd` (housing.ts).
- **Handler:** Registered once; per-species `HERD_CAPACITY_CAPS`; new herds get `PURCHASE_STARTER_RESERVE_DAYS` feed/water.
- **Engine mutation:** Purchase posts cash/debit, creates unique herd id, writes arrival movement and standstill (`arrivalStandstill`).
- **Scheduler / Night caller:** Herd arrival effects are consumed on the next tick (dispatcher always supplies the livestock system).
- **Persisted state and invariants:** Housing capacity and `assertLivestock` bound state at commit.
- **Observation / alert:** New herd, reserves and standstill are observable.
- **Ledger / NAV / settlement:** Purchase capital/receivable posts once and enters NAV.

Exact source symbols: src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock; src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill; src/farmbench/engine/housing.ts#checkHousingCapacity.

## Positive path

Buy breeder sows and a starter ration; assert unique ids, arrival standstill and positive cash reserve.

## Negative / guard path

Buy above the species cap or on a full housing structure; assert a specific rejection with unchanged cash.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
