# Stage 3 — Pivot A: add an enterprise

Stage verdict: **Fully functional by source**.

## Scope

`manage_bees action=establish`, `manage_poultry`, `buy_livestock`; new state activates the correct domain and next tick simulates it.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `manage_bees action=establish`, `manage_poultry`, `buy_livestock`; new state activates the correct domain and next tick simulates it. | source-verified |
| Reachable | `manage_bees` (apiary.ts:45 / livestock.ts), `buy_livestock` (livestock.ts:99), poultry tools (poultry.ts). | source-verified |
| Executed | Registered once; `manage_bees establish` is catalog-gated by `max_colonies`/`hive_value_cents`. | source-verified |
| Effective | Handlers create real apiary/livestock state and post capital via ledger. | source-verified |
| Observable/recoverable | New herd/apiary appears in `get_observation` and status tools. | source-verified |
| Settled/durable | Apiary debits cash and credits `apiary`; herd purchase posts once; both enter NAV. | source-verified |
| Repeatable/economical | Establish bees mid-season; assert `activeDomains` gains `apiary`, the hive ids persist, and the next tick consumes a canonical apiary slot. / Establish beyond `max_colonies` or on an unregistered `manage_poultry` action; assert a validation rejection with unchanged domains. | source-verified |

## Complete trace

- **Public tool / action and schema:** `manage_bees action=establish`, `manage_poultry`, `buy_livestock`; new state activates the correct domain and next tick simulates it.
- **Registration and availability predicate:** `manage_bees` (apiary.ts:45 / livestock.ts), `buy_livestock` (livestock.ts:99), poultry tools (poultry.ts).
- **Handler:** Registered once; `manage_bees establish` is catalog-gated by `max_colonies`/`hive_value_cents`.
- **Engine mutation:** Handlers create real apiary/livestock state and post capital via ledger.
- **Scheduler / Night caller:** `createSession` always supplies `animals`/`apiary` catalogs (dispatcher.ts:401-402), so the fixed system set simulates the new domain on the next tick.
- **Persisted state and invariants:** `activeDomains` gains the new domain; `assertDomainCapabilities` runs in the facade; `assertApiaryContracts`/`assertLivestock` bound records.
- **Observation / alert:** New herd/apiary appears in `get_observation` and status tools.
- **Ledger / NAV / settlement:** Apiary debits cash and credits `apiary`; herd purchase posts once; both enter NAV.

Exact source symbols: src/farmbench/engine/active-domains.ts#activeDomains; src/farmbench/engine/active-domains.ts#assertDomainCapabilities; src/farmbench/engine/facade.ts; src/farmbench/engine/systems.ts#createStandardSystems; src/farmbench/runner/dispatcher.ts#createSession; src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees.

## Positive path

Establish bees mid-season; assert `activeDomains` gains `apiary`, the hive ids persist, and the next tick consumes a canonical apiary slot.

## Negative / guard path

Establish beyond `max_colonies` or on an unregistered `manage_poultry` action; assert a validation rejection with unchanged domains.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
