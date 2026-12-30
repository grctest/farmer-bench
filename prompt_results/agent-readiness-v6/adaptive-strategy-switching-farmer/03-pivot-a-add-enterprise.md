# 03 — Pivot A: add an enterprise

## Evidence header

- Seed `--seed 1` (planned), ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.
- Evidence class: `source-verified` (no runtime probe).

## Scope

`manage_bees action=establish`, `manage_poultry` with a registered action, or `buy_livestock`;
verify new state presence activates the correct domain and that the next tick simulates it. Do not
assume all enterprise tools are un-gated.

## End-to-end trace

| Tool / action | Exact schema and registration | Availability predicate | Handler → engine mutation | Domain activation | Tick caller | Persisted state & invariants | Observation / alert | Ledger / NAV |
|---|---|---|---|---|---|---|---|---|
| `manage_bees action=establish` (M/A/E) | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` order 82; hand-written action handling via `invokeApiaryTool` → `manageBees` (`registry-livestock-bees.ts`) | no `available`/`prerequisite`; always exposed | `manageBeesCore` (`action === 'establish'`): reads catalog `apiary.colony`, checks `max_colonies`, checks cash against `hive_value_cents`, allocates colony id (`allocateColonyId`), debits `apiary` / credits `cash` via `postLedgerEntry`, stamps `apiaryColonyHighWater` | `activeDomains` adds `apiary` and `bees` when `state.apiary.length > 0` | `createStandardSystems` always includes `createApiarySystem(options.apiary)` (catalog-derived); `standardSystemNames` includes `apiary`; `endPhase` builds the same set | `state.apiary`, `extendedSystems.apiaryColonyHighWater`; invariant hub `assertApiaryDepth` + high-water check | `manage_bees action=inspect` returning colony condition; `get_observation.domains`; `opportunity` `bees` | ledger debit `apiary`, credit `cash`; NAV `apiary` component in `scoreFarmRun` |
| `buy_livestock` (M/A/E) | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` order 81.1; TypeBox schema `species`, `head`, optional `housing`, `housingId`, `facilityId`, `lactating`, `lactationDay`, `daysBred` | always exposed (no prerequisite) | `buyLivestock` → `buyLivestockFromSales` for non-dairy; catalog price, starter feed reserve, housing caps, cash gate | `activeDomains` adds `livestock` when `state.livestock.length > 0` | `createStandardSystems` always includes `createLivestockSystem(options.animals)`; `standardSystemNames` includes `livestock` | `state.livestock` (`HerdState`) invariant-checked; `herdIdHighWater` invariant | `get_herd_status` / `get_livestock_guide`; `get_observation.domains`; opportunity `bootstrap_herd`, `herd` | ledger stock purchase; NAV `livestock` component and `totalWeanedHeadPremiumCents` |
| `manage_poultry` (M/A/E) | `src/farmbench/tools/registry/poultry.ts` order 27; actions `register`, `set_eggs`, `place`, `light`, `molt`, `status` | no prerequisite; visible at all times | `register: registerPoultryCycle(state, herdId)`; other actions mutate poultry cycle seam | requires an existing herd (poultry is an attribute of a herd, not a new domain) | chicken lifecycle runs in livestock system | poultry seam checked in invariant hub | `manage_poultry action=status` | no separate enterprise; eggs/meat via `sell_product` |
| Domain activation / capability | `src/farmbench/engine/active-domains.ts#activeDomains` | derived from state | `domainCapabilityMap` reports `enabled`/`present`; `assertDomainCapabilities` fails if a domain is enabled without state proof | — | `facade.ts#endPhase` and `createRun` call `assertDomainCapabilities` on validated ticks | `state.extendedSystems` optional seams omitted when absent | `get_observation.capabilities` | — |

## Stage assessment

- **Exposed** — pass: all three tools have a single registry entry; `manage_bees` and
  `buy_livestock` are exposed day 0; `manage_poultry` is registered and action-validated.
- **Reachable** — pass with caveat: `manage_bees action=establish` and `buy_livestock` require cash
  (and, for bees, the catalog `apiary.colony` seam); both return explicit `INSUFFICIENT_FUNDS`
  with `enablingTool: 'borrow_operating_line'`. `manage_poultry register` requires an existing
  `herdId` and returns `UNKNOWN_HERD` otherwise.
- **Executed** — pass: hand-written actions reach real engine helpers; mutation is posted through
  `postLedgerEntry` on bees.
- **Effective** — pass: new apiary/livestock presence is exactly the predicate `activeDomains`
  reads; systems are part of the fixed canonical set and run on the next tick in their slot.
- **Observable and recoverable** — pass: `domainCapabilityMap`, `get_observation.domains` and
  `get_bootstrap_*` levers expose the newly active line; `manage_bees action=inspect` shows
  colony state.
- **Settled and durable** — pass: ledger + inventory/state persisted; NAV components include
  apiary/livestock; invariants catch malformed state.
- **Repeatable and economical** — source-verified path is repeatable; no fixed-seed economic proof.

## Notes

- `activeDomains` deliberately activates `apiary` **and** `bees` together from `state.apiary`, so
  there is no independent `bees` flag to get out of sync.
- `buy_livestock` for `bees` redirects to `manage_bees action=establish` with
  `USE_APIARY_TOOL` and an enabling tool, so the bee path is not duplicated.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: pivot A supported in source; economic result unverified
