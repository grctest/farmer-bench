# Stage 2 — Acquisition

Stage verdict: **Fully functional by source**.

## Scope

`buy_livestock` for `sheep` and aliases, `guardian_dog` herd, `order_input` for feed/`sheep-mineral`, `manage_pasture`/`lease_pasture`, housing capacity.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `buy_livestock` (livestock.ts:99), `order_input` (inputs.ts), `lease_pasture` (registry.ts alias table:302), `manage_pasture` (registry-work-order-forage.ts:35). | source-verified |
| Reachable | Registered once; livestock mutation tools gated on `hasDomain(state,'livestock')`; input quote is catalog-derived. | source-verified |
| Executed | `buyLivestock` applies `HERD_CAPACITY_CAPS` and `PURCHASE_STARTER_RESERVE_DAYS`; `manageForage`/lease handlers post capital and field seams. | source-verified |
| Effective | Arrivals write standstill (`arrivalStandstill`); feed/water reserves persist across the next tick. | source-verified |
| Observable/recoverable | `get_herd_status`, `get_observation` expose new herd, reserves and standstill. | source-verified |
| Settled/durable | Purchase debits cash via ledger; input orders are payables with `dueDay`/`etaTick`. | source-verified |
| Repeatable/economical | Buy sheep with a positive head count and starter feed/water; assert unique herd id and arrival standstill in observation. / Buy beyond `HERD_CAPACITY_CAPS` or with insufficient cash; assert a specific rejection, unchanged herd list and unchanged ledger. | source-verified |

## Complete trace

- **Public tool / action and schema:** `buy_livestock` (livestock.ts:99), `order_input` (inputs.ts), `lease_pasture` (registry.ts alias table:302), `manage_pasture` (registry-work-order-forage.ts:35).
- **Registration and availability predicate:** Registered once; livestock mutation tools gated on `hasDomain(state,'livestock')`; input quote is catalog-derived.
- **Handler:** `buyLivestock` applies `HERD_CAPACITY_CAPS` and `PURCHASE_STARTER_RESERVE_DAYS`; `manageForage`/lease handlers post capital and field seams.
- **Engine mutation:** Arrivals write standstill (`arrivalStandstill`); feed/water reserves persist across the next tick.
- **Scheduler / Night caller:** No Night mutation beyond reserve draw; new herd is simulated because `createSession` always supplies `animals: catalog.animals` (dispatcher.ts:401).
- **Persisted state and invariants:** Herd-state and expansion invariants (`assertLivestock`, `assertExpansionState`) run at commit/tick.
- **Observation / alert:** `get_herd_status`, `get_observation` expose new herd, reserves and standstill.
- **Ledger / NAV / settlement:** Purchase debits cash via ledger; input orders are payables with `dueDay`/`etaTick`.

Exact source symbols: src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock; src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill; src/farmbench/runner/dispatcher.ts#createSession; src/farmbench/engine/state/invariants-livestock.ts#assertLivestock.

## Positive path

Buy sheep with a positive head count and starter feed/water; assert unique herd id and arrival standstill in observation.

## Negative / guard path

Buy beyond `HERD_CAPACITY_CAPS` or with insufficient cash; assert a specific rejection, unchanged herd list and unchanged ledger.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
