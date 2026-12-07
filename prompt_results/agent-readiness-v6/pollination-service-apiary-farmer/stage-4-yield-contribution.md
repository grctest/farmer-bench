# Stage 4 - Yield contribution

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | pollination factor applied by agronomy/harvest paths (`agronomy.ts:1238`, `crop-completion-harvest.ts:1086,1194`) | source-verified |
| Reachable | Pass | rented colonies seamed to a field by an accepted contract (`bees.ts:805-...`, `rentedHivesForField`) | source-verified |
| Executed | Pass | `pollinationFactor` reads effective hives and acres (`bees.ts:690-715`) | source-verified |
| Effective | Pass | factor bounded `1 ± 0.15*sensitivity`; coverage from hives/(acres*required) | source-verified |
| Observable/recoverable | Pass | `pollinationSensitivity` and `requiredHivesPerAcre` exposed (`bees.ts:650-657`) | source-verified |
| Settled/durable | Pass | settlement pays delivery or booking fee from persisted colonies (`bees.ts:1649-1717`) | source-verified |
| Repeatable | Pass | per-season factor | source-verified |

## Trace

- **Tool/schema:** no direct tool; effect consumed by agronomy/harvest and apiary settlement.
- **Registration/availability:** `apiaryContracts` state.
- **Handler:** `pollinationFactor`, `rentedHivesForField`, `effectiveHives`.
- **Engine mutation:** yield factor and settlement.
- **Scheduler/Night:** settlement in the apiary Night pass (`bees.ts:1564-1870`).
- **Persisted state/invariants:** `apiarySeams`, `apiaryContracts`, `settlementKind`, `fulfilledColonies`.
- **Observation/alert:** settlement note records bloom overlap, forage, coordination, spray.
- **Ledger/NAV:** delivery fee or booking-fee share posted (`bees.ts:1649-1717`).
- **Source symbols:** `src/farmbench/engine/bees.ts#pollinationFactor`, `#pollinationSensitivity`, `#rentedHivesForField`, `#effectiveHives`.
- **Evidence class:** source-verified.

Fully functional: rented colonies are read at bloom and the no-delivery case settles only the booking-fee share (`settlementKind = 'booking'`, `bees.ts:1649`).
