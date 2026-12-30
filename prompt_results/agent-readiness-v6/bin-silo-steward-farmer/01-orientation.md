# 01 — Orientation

Persona step: before touching a bin, the steward must see lot moisture, the
wet-holding clock, heating/mycotoxin risk, prep state, capacity, failed assets,
and the tools that enable each next action.

## Tools in this stage

| Public tool / action | Schema (provider view) | Domain / phase | Registration | Availability predicate | Evidence |
|---|---|---|---|---|---|
| `get_storage_status` | read-only; optional `lotId`/`lot_id`, common read keys; `additionalProperties: false`; `dry_run` refused | `observe` / `*` | `src/farmbench/tools/registry/observability.ts#getStorageStatus` (local const, published via `observabilityToolEntries`) | none (`phase: '*'`); state-independent | source-verified |
| `get_infrastructure_status` | read-only | `observe` / `*` | `src/farmbench/tools/registry/infrastructure.ts` | none | source-verified |
| `get_bin_safety_status` | read-only; optional `lotId`/`lot_id`, `structureId` | `storage` / `*` | `src/farmbench/tools/registry/infrastructure.ts` (`order 59.96`) | none | source-verified |

All three are admitted through `TOOL_REGISTRY` →
`providerVisibleTools()` → `isAgentAdmitted()` (no `placeholder`, not
`agentSafe: false`) and exported by `exportToolSchemas()`.

## End-to-end trace

### `get_storage_status`

1. **Boundary** — `validateToolArgs` (`src/farmbench/runner/tool-validation.ts#validateToolArgs`)
   normalizes snake/camel aliases (`normalizeToolArgKeys`) and runs the
   generated closed schema. `dry_run` is rejected for read tools.
2. **Handler** — `observability.ts#getStorageStatus` invokes
   `weatherForRead(state, context)` → `engine/weather.ts#weatherForStateRead`,
   resolving today's air through the **regime-aware** resolver (the same one the
   aeration engine uses).
3. **Engine read** — each lot is priced by
   `drying.ts#preSaleStorageRiskView` → `grainStorageRiskReadout`, which calls
   `mycotoxinRiskContextForLot`, `mycotoxinRiskIndex`, `siloHeatingRisk` and
   `wetBinSpoilageBu`. It publishes, per lot: `moisturePct`, `wetHoldingHours`,
   `wetHoldingLimitHours`, `mycotoxinRiskIndex`, `siloHeatingRisk`,
   `nextDaySpoilagePct`, `sampleGradeSuspected`, `status` (`unknown` /
   `dry_safe` / `wet_holding` / `wet_limit_exceeded` / `heating`),
   `equilibriumMoisturePct`, `grainTemperatureC`/`grainTemperatureSource`.
   `grainTemperatureC` is the lot's recorded reading, else
   `PROVISIONAL_WARM_GRAIN_TEMP_C` (25 °C) labelled `provisional_assumption` —
   never the day's air temperature.
4. **Capacity/prep/asset reads** — `storageIntakeRuleReadout` publishes per-bin
   `capacityBu`/`occupiedBu`/`availableBu`/`atCapacity`; `grainStorageView`
   (`engine/observe-views-slices.ts#grainStorageView`) adds
   `prepFreshDaysRemaining`, `binBaited`, `riskSummary`, `linkedAsset
   inspectionDue`, `stormDamagePct`.
5. **Observation/alerts** — `observe-alerts.ts#storageAerationAlerts` raises
   `storage:aeration:<lot>` (severity low, `enablingTool: 'manage_storage'`) when
   a stored lot is >1 pt above today's equilibrium.
6. **Persistence** — read-only; returns the same state object. No ledger or NAV
   effect.
7. **Unit caveat** — the desk's `assigned` filter is
   `lot.unit === structure.capacityUnit` (`observe-views-slices.ts`), so a
   pounds oilseed lot in a bushel bin is invisible in the capacity slice (see
   [03-intake.md](03-intake.md), F-02).

### `get_infrastructure_status` / `get_bin_safety_status`

- `get_bin_safety_status` merges `resolveBinEntrySafety` (oxygen, harness,
  standby observer), `binSafetyStatus` per lot (dust/fire + mycotoxin) and
  `binEntryAllowed`, and includes `binEntry` reasons per lot.
- **Drift (F-06, Low):** it resolves air via raw `weatherForRunDay` with
  `context.seed ?? 'farmbench'` and falls back with
  `lot.grainTemperatureC ?? air.airTemperatureC`, which contradicts the
  "never air temperature as grain temperature" rule the storage read and
  aeration engine enforce, and bypasses the regime-aware resolver.

## Evidence matrix

| Check | Tool/symbol | Result | Evidence |
|---|---|---|---|
| Single registration per tool | `registry.ts#TOOL_REGISTRY` throws on duplicate names | pass | source-verified |
| Provider visible | `providerVisibleTools` / `exportToolSchemas` | pass | source-verified |
| Schema admits `lotId` + `lot_id` | common arg keys in generated schema | pass | source-verified |
| Phase | `phase: '*'` for all three; `phase: 'M/A/E'` for mutations | pass | source-verified |
| Read-only (no state change) | `readOnly: true`; handler returns `state` unchanged | pass | source-verified |
| Air source labelled | `airSource: 'weather' \| 'default'` | pass in `get_storage_status` | source-verified |
| Grain temperature never air temp | `PROVISIONAL_WARM_GRAIN_TEMP_C` + `grainTemperatureSource` | pass in `get_storage_status`; **fails** in `get_bin_safety_status` | source-verified (F-06) |
| Equilibrium from weather | `aerationEquilibriumMoisturePct(tMin+tMax)/2, RH` | pass | source-verified |
| Prep freshness observable | `prepFreshDaysRemaining` from `binPrepFreshDaysRemaining` | pass (but factor is year-gated, F-04) | source-verified |
| Failed-asset observable | `linkedAsset`/`inspectionDue`, `riskSummary`, `condition` | pass | source-verified |
| Aeration opportunity alert | `storage:aeration:<lot>` names `manage_storage` | pass | source-verified |
| Nav/ledger effect | none (read) | pass | source-verified |

## Gate verdict for this stage

| Gate | Verdict |
|---|---|
| Exposed | pass |
| Reachable | pass (unconditional in `*`) |
| Executed | pass (read handler) |
| Effective | pass with F-06 caveat for `get_bin_safety_status` |
| Observable/recoverable | pass (alerts, statuses, enabling tool) |
| Settled/durable | n/a (read) |
| Repeatable | pass |

**Stage verdict: functional** (read path), with the F-06 observability drift on
`get_bin_safety_status`.
