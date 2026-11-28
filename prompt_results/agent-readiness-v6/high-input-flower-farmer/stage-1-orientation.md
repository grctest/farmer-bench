# Stage 1 — Orientation — high-input flower farmer

Verdict: **Partially functional**. Evidence: **source-verified** / **committed-artifact**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `get_protected_structure_status`, `get_climate`, `get_field_status`, `get_observation`, `get_profit_levers` | `tools/registry/greenhouse.ts#greenhouseToolEntries`, `tools/registry/observability.ts#observabilityToolEntries` | single registrations | source-verified |
| Reachable | crop compatibility | `catalog/schemas.ts#FLOWER_CROP_IDS`, `engine/crops.ts#parseCropCatalog` | flower ids load with flowering cut plans | source-verified |
| Effective | bloom alerts | `engine/observe-alerts.ts#domainObservationAlerts` | generic stand alerts; no flower-heat alert (AUD-02) | source-verified |

## Trace

- **Exposed / reachable:** protected-structure/climate reads and crop compatibility are discoverable before capital commitment.
- **Executed:** dispatcher gating source-verified only.
- **Effective:** structure/climate state is persisted; flower-specific heat disclosure missing.
- **Observable:** no dedicated flower-pollination or heat alert (HI-05, AUD-02).

## Gaps

- AUD-01 (High) stale premise; AUD-02 (Medium) heat rule; HI-05 (Medium) pollination seam.

## Verdict rationale

Generic orientation works; flower-specific alerts do not.
