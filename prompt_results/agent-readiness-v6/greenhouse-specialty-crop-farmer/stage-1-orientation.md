# Orientation — greenhouse specialty crop farmer

**Verdict: Partially functional — transplant expiry not projected in field status (GRH-05).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `get_protected_structure_status`, `manage_greenhouse status`, `get_field_status`, `get_postharvest_status`, `get_observation` | registries live | source-verified |
| Reachable | capital/domain predicates | status tools reachable | source-verified |
| Observation | covered acres, climate/humidity, sticky counts, disease factor, transplant alerts, line capacity | live | source-verified |
| Transplant expiry | no `expiryDay`/`cellsRemaining`/`compatibleCrops` in field status (GRH-05) | alerts only | source-verified |
| Economics | no protected payback band | GRH-01 | committed-artifact |

## Trace

The agent sees covered acres, climate, sticky counts, disease factor, transplant alerts and line capacity, but ready-batch expiry/cells are not projected into field status (GRH-05).

## How to fix

Publish `expiryDay`/`cellsRemaining`/`compatibleCrops` in `get_field_status`.
