# Stage 2 — Acquisition and housing

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`buy_livestock` for `swine`, `order_input` for feed/minerals, `create_housing`/`move_herd` for confinement capacity; catalog head limits, arrival movements and housing activation.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `buy_livestock`, `order_input`, `create_housing`, `move_herd` registered once. | source-verified |
| Reachable | Livestock domain gate; input quote catalog-derived; housing requires a field/structure. | source-verified |
| Executed | `buyLivestock` applies `HERD_CAPACITY_CAPS` and starter reserves; arrival writes standstill. | source-verified |
| Effective | Housing capacity and departure/arrival change live herd state; purchased pigs are not immediately saleable without a gate pass. | source-verified |
| Observable/recoverable | `get_herd_status` and `get_observation` expose new herd, standstill and housing. | source-verified |
| Settled/durable | Purchase debits cash; housing capital posts to structures/NAV. | source-verified |
| Repeatable/economical | Positive head count → unique herd id, arrival standstill, activated housing; over-capacity/insufficient cash → specific rejection. | source-verified |

## Complete trace

- **Public tool / action and schema:** `buy_livestock` (`swine` and aliases), `order_input`, `create_housing`, `move_herd`.
- **Registration and availability predicate:** Livestock domain gate; `createSession` supplies `animals: catalog.animals` (dispatcher.ts:401).
- **Handler:** `buyLivestock` applies `HERD_CAPACITY_CAPS`, `PURCHASE_STARTER_RESERVE_DAYS`; housing handlers post capital and structure ids.
- **Engine mutation:** Arrival standstill (`arrivalStandstill`); housing capacity and movement persist.
- **Scheduler / Night caller:** New herd simulated in canonical `animals` system; no extra Night wiring.
- **Persisted state and invariants:** `assertLivestock` and structure/expansion invariants hold at commit.
- **Observation / alert:** `get_herd_status`, `get_observation` expose new herd, reserves and standstill.
- **Ledger / NAV / settlement:** Purchase debits cash; housing capital in NAV structures bucket.

Exact source symbols: src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock; src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill; src/farmbench/engine/housing.ts#checkHousingCapacity; src/farmbench/engine/state/invariants-livestock.ts#assertLivestock.

## Positive path

Buy a breeder band within catalog head limits, activate confinement housing and move the herd; assert standstill and capacity in observation.

## Negative / guard path

Buy beyond head limits or with insufficient cash; assert a specific rejection with unchanged herd list, cash and structures.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
