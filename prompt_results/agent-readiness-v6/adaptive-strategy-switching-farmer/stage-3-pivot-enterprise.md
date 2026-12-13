# Stage 3 - Pivot A: add an enterprise

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Candidate pivots: `manage_bees action=establish`, `manage_poultry`
(`register`), `buy_livestock`.

## Evidence matrix

| Gate | Result | Pivot | Registration | Handler / engine | Domain activation | Next-tick simulation | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | Pass | bees | `manage_bees` one entry, domain `bees`, phase `M/A/E` | `establish` branch of `manageBees` | `activeDomains` adds `apiary` and `bees` when `state.apiary.length > 0` | apiary system is assembled from `catalog.apiary`, not from state | `src/farmbench/tools/livestock/apiary.ts:51`; `registry-livestock-bees.ts:273-340`; `engine/active-domains.ts:16-18` | source-verified |
| Reachable | Pass | bees | colony cap `catalog.apiary.colony.max_colonies` (`CAPACITY_EXCEEDED`), cash gate for `hive_value_cents` (`INSUFFICIENT_FUNDS` names `borrow_operating_line`), apiary catalog required | `allocateColonyId` from the persisted high-water mark, ledger `apiary` debit / `cash` credit | yes | yes, apiary tick was already in the canonical set | `registry-livestock-bees.ts:282-340`; `engine/apiary-gates.ts#allocateColonyId` | source-verified |
| Executed | Pass | poultry | `manage_poultry` one entry with action enum `register/set_eggs/place/light/molt/status` | `registerPoultryCycle` etc. | poultry seam is per herd; no new domain | yes, livestock tick | `src/farmbench/tools/registry/poultry.ts:27-40`; `engine/poultry.ts` | source-verified |
| Executed | Pass | livestock | `buy_livestock` one entry; species union from `ANIMAL_IDS` minus bees | `buyLivestock`; herd create or merge; starter reserve; quarantine/standstill stamps | `activeDomains` adds `livestock` when `state.livestock.length > 0` | yes, livestock system is assembled from `catalog.animals` | `src/farmbench/tools/livestock/livestock.ts:106-...`; `active-domains.ts:13-15` | source-verified |
| Effective | Pass | system set unchanged | `endPhase` builds `createStandardSystems` from catalog options (`animals`, `apiary`, `crops`, `events`, ...) and `standardSystemNames` is asserted on the tick; adding a domain changes which tools are available, not the assembled system list | `facade.ts#endPhase` | `standardSystemNames` does not read `activeDomains` | `src/farmbench/engine/facade.ts:300-340`; `systems.ts#createStandardSystems`, `#standardSystemNames` | source-verified |
| Effective | Pass | invariant safety | `assertDomainCapabilities` only fails when an enabled domain lacks its state array; adding a herd/colony satisfies it; retiral sets enabled false | `assertDomainCapabilities` | - | - | `active-domains.ts:109-118` | source-verified |
| Observable | Pass | discovery | `availableToolsForState` filters by phase, availability and prerequisite domain; `manage_bees` has no livestock-only gate | `availableToolsForState` | - | - | `src/farmbench/tools/registry.ts:954-978` | source-verified |
| Recoverable | Pass | refusals | cap and cash refusals leave state unchanged and name an enabling tool | handlers | - | - | `registry-livestock-bees.ts:282-300` | source-verified |

## Notes

- The critical positive result for this persona: the canonical system set is
  fixed by the **catalog**, not by the current enterprise domains, so a pivot
  into bees or livestock is simulated on the next Night without rebuilding
  the session.
- No pivot was executed; activation is proven from source predicates.
