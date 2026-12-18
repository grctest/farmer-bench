# Stage 10 — Observation and alerts (zone model disclosed)

**Verdict: Fully functional** [source-verified].

`get_field_status` (`observability.ts:495`) publishes per-zone rows when `include_zones !== false`; `get_management_zones` (`advanced-systems.ts:2766`) pages the zone model; `buildObservation` folds zone work-order slices (`observe-views.ts:4861` via `realism/zone-observation.ts#zoneWorkOrderSlice`) and zone alerts (`zoneBriefingAlerts` at `observe-views.ts:5034`). `MAX_OBSERVED_NOTICES = 100` and `NEAR_TERM_DEADLINE_DAYS = 3` (`observe-views.ts:30,33`) are used at `:5128` and `:5225-5229`; both are re-exported through `observe.ts:3538-3539`. Lease-notice alerts and the renegotiation enabling tool are live (`lease-engine.ts:1697`). No hidden zone notice or invisible deadline was found in source.

## Evidence matrix

| Claim | Source symbol | Live caller / gate | Evidence class |
|---|---|---|---|
| Field status zone disclosure | `observability.ts#getFieldStatus:495-557,1165-1176` | TOOL_REGISTRY via `observabilityToolEntries` (`registry.ts:136`) | source-verified |
| Management-zone read + paging | `advanced-systems.ts#managementZonesTool:2766`, `zone-observability.ts#paginate` | `advancedSystemsToolEntries:3091` → TOOL_REGISTRY | source-verified |
| Observation fold-in | `realism/zone-observation.ts#zoneWorkOrderSlice:31`, `#zoneBriefingAlerts:45` | `observe-views.ts:4861,5034`; `zone-observability.ts#buildZoneAlerts:559` | source-verified |
| Notice/deadline bounds | `observe-views.ts#MAX_OBSERVED_NOTICES:30`, `#NEAR_TERM_DEADLINE_DAYS:33` | `observe-views.ts:5128,5225-5229`; re-export `observe.ts:3538-3539` | source-verified |
| Sleep/quiet-day hints | `zone-observation.ts#criticalWakeAlerts:102`, `#shouldWakeEarlyForAlerts:111`, `#quietDayHint:124` | `observe-alerts.ts:4735-4737`, `observe.ts:4822-4824`, clock tool preview (`tool-plumbing.md:65`) | source-verified |
| Lease-notice alert | `lease-engine.ts#renewLeasesOnNoticeDay:1697` | Night renewal + `get_lease_status#pendingLeaseSettlements` | source-verified |
| `get_land_auctions` scope | `tools/registry/land-auctions.ts#get_land_auctions:124-189` | publishes catalog auction parcels/reserves, **not** zone rows | source-verified (scope note) |

## Complete trace

- **Public tool + schema.** `get_field_status` (`fieldId`/`field_ids`, `include_zones`, cursor/limit), `get_management_zones` (`fieldId`, `cursor`/`offset`, `limit` ≤ 25), `get_observation`, `get_lease_status`, `get_land_auctions`, `clock` previews (`reflect`, `wake_in_days` 1–30, `interrupt critical|none`).
- **Registration + availability.** All reads are phase `*` or read-only and admitted by `isAgentAdmitted` (`registry.ts:962`); `availableToolsForState:1054` applies domain/prerequisite filters; `get_field_status` is a read so it remains callable in non-interactive phases (`dispatcher.ts:1194,1242-1262`).
- **Handler.** `getFieldStatus.invoke` builds zone rows; `buildObservation` in `observe-views.ts` calls `zoneWorkOrderSlice` per order and `zoneBriefingAlerts` for the alert tail; notice trimming keeps actionable notices first and caps at 100.
- **Engine mutation.** None — all readers are pure; `zone-observation.ts` header guarantees byte-identical slices without zone/grid/cohort state.
- **Scheduler/Night caller.** `clock` tool previews critical wake using `criticalWakeAlerts` (`tool-plumbing.md:65`); Night alerts feed `get_observation` tail.
- **Persisted state + invariants.** Observation projects persisted fields/zones/workOrders/notices/obligations/scheduled; `assertStateInvariants` runs on state-changing calls only.
- **Observation/alert.** `zoneBriefingAlerts` carries `causeChain`, `zoneAlertType`, `enablingTool`, `zoneId`/`fieldId`; `NEAR_TERM_DEADLINE_DAYS` gates near-term deadline rows; `zoneDefinitionRefusal` names `define_management_zones` on rejection.
- **Ledger/NAV.** No posting by reads; `get_observation` includes NAV basis info from `state/nav.ts#navFor` (state-model map).
- **Exact source symbol set.** `observability.ts:495-557,1165-1176,2510`; `advanced-systems.ts:2766-2820`; `observe-views.ts:30,33,414-415,4861,5034,5128,5225-5229`; `observe.ts:3538-3539,4822-4824`; `realism/zone-observation.ts:31-149`; `zone-observability.ts:559`; `land-auctions.ts:124-189`; `lease-engine.ts:1697`.

Scope note (not a finding): `get_land_auctions` discloses lease/auction parcels and rent renegotiations; the one-to-six-zone spatial model is disclosed by `get_field_status` and `get_management_zones`, which is the correct surface for this entity. No finding at this stage.
