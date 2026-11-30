# Stage 2 — Acquisition

`buy_livestock` for canonical `sheep`/aliases, `guardian_dog`, `order_input` feed/mineral, `manage_pasture` assign/status/cut, `lease_pasture` and housing capacity are live with state-derived gates. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | livestock, inputs, pasture and housing tool entries registered |
| Reachable | Pass | cash, catalog species, fence/pasture and housing gates |
| Executed | Pass | `buy_livestock` handler writes unique herd id and starter reserves |
| Effective | Pass | species catalog defaults, pasture assignment, housing capacity enforced |
| Observable | Pass | `get_herd_status`, `manage_pasture status`, housing readouts |
| Settled/durable | Pass | cash ledger, inventory, herd state; `assertLivestock` |
| Repeatable | Pass | unique ids, phase/capacity gates |

## Complete trace

- **Public tool / schema:** `buy_livestock` (species, count, optional age/weight), `order_input` (product, quantity), `manage_pasture` (`assign`/`status`/`cut`), `lease_pasture`, housing tools.
- **Registration / predicate:** livestock/expansion registry entries → `TOOL_REGISTRY`; `availableToolsForState` gates cash/certifications/opening state.
- **Handler:** `registry` livestock buy handler resolves species catalog defaults, checks cash and unique id, posts ledger.
- **Engine mutation:** `engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES`, `engine/livestock-reserves.ts#dailyMortality`, `engine/housing.ts#checkHousingCapacity`, `engine/grazing.ts#grazePaddock`.
- **Scheduler / Night:** `engine/livestock-tick.ts` and Night passes advance reserves/pasture.
- **Persisted state / invariants:** `state.livestock`, `state.inventory`, `state.finance`; `assertLivestock`.
- **Observation / alert:** herd/pasture/housing readouts name enabling tools.
- **Ledger / NAV:** purchase expense posted once; herd value enters NAV.
- **Source symbols:** `engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES`, `engine/housing.ts#checkHousingCapacity`, `engine/grazing.ts#grazePaddock`, `tools/registry/animal-care.ts#animalCareToolEntries`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
