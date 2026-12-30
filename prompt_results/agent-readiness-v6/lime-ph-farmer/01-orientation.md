# 01 — Orientation

Read the field's pH, soil class, nutrient pools, lime state and sufficiency
before deciding whether to test or lime.

## Public surface traced

| Item | Exact value |
|---|---|
| Tools | `get_field_status` (observe, order 1.5, `*`, read-only), `get_soil_report` (observe, order 20, `*`), `get_soil_status` (observe, order 1.8, alias of `get_soil_report`), `get_nutrient_status` (observe, order 1.93, `*`, read-only), `get_zone_detail` (observe, order 1.6, `*`) |
| Registration | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries`; one entry each, no duplicates (checked) |
| Availability | phase `*`; no `prerequisite`; `availableToolsForState` admits them in the opening state; `isReadTool` true (name `get_*`, no `readOnly: false`) |
| Handler | `get_field_status` inline at `observability.ts#get_field_status`; `get_soil_status` delegates to `soilReportTool`; `get_nutrient_status` at `observability.ts#getNutrientStatus`; `get_soil_report` at `observe.ts#getSoilReport` |
| Engine mutation | none (all read-only) |
| Scheduler / Night | none |
| Persisted state read | `field.soil.ph`, `field.soil.*KgHa`, `field.soilClass`, `field.lime.status/appliedYearIndex/appliedDay/spreaderId`, `field.soilTests[]`, `field.managementZones[]` / `field.zones[]`, `field.zoneSoils` |
| Invariants | `assertStateInvariants` (no lime-specific invariant) |
| Ledger / NAV | none |
| Alert / enabling tool | `fieldDecisionProjection` publishes `limeStale` and `limeAdvice` (advisory, `enablingTool: apply_lime`) into `buildObservation`; no dedicated stale-lime alert |
| Evidence | `source-verified` |

## What the reads actually expose

- `get_field_status` returns `soil.ph` **rounded to 1 decimal**
  (`Math.round(field.soil.ph * 10) / 10`), `soilClass`, `limeStatus`
  (status word only), and a `zones[]` summary that carries `zoneId`, `acres`,
  `cropId`, `stage`, `yieldPotentialPct` — **no zone soil pH**.
- `get_soil_report` / `get_soil_status` return the persisted `soilTests` with
  `status: complete|pending`, composites, `availableAt`, nitrate credit and a
  `lime` object built from `limeStaleStatus({...})` (so `stale`,
  `ceilingDragRetained`, `reason` and `seasonsSinceApplication` are visible),
  plus `soilClassYieldMultiplier`.
- `get_nutrient_status` returns `soil.ph` at full precision, `limeStatus`, and
  `sufficiency` rows from `nutrientSufficiencyBand(...)` which relabels the
  active-uptake fraction and `phQuality` from `nutrientUptakeProfile`.
- `get_zone_detail` returns `yieldPotentialPct`, pest/disease, prescriptions
  and cells, but **not** the zone soil object (`field.zoneSoils[zoneId]`).

## Gate results

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | one registry entry per tool; provider-visible; read-only |
| Reachable | Pass | `observe` has no domain prerequisite; usable at day 1 |
| Executed | Pass (read) | handlers read persisted `FarmState` |
| Effective | Pass for field-level; **Partial** for zone-level | zone pH (`field.zoneSoils`) is not surfaced; `get_field_status` shows the field scalar only |
| Observable / recoverable | Partial | stale lime + `limeStale` boolean exist; no alert or `noticeEnablingTool` for stale lime; zone pH not exposed |
| Settled / durable | n/a | read-only |
| Repeatable / economical | n/a | read-only |

## Findings touched

- `F-LP-04` per-zone pH is not observable through the orientation reads, and
  `get_field_status` rounds pH to 1 dp (a 5.96 field displays as `6.0`, i.e.
  inside the optimal band).
- `F-LP-07` stale-lime state has no alert/next-tool notice; it is a boolean on
  the observation and a field on `get_soil_report` only.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `get_field_status` returns rounded pH, `soilClass`, `limeStatus` | source-verified | `src/farmbench/tools/registry/observability.ts` (`get_field_status` row, `ph: Math.round(...*10)/10`, `limeStatus`) |
| `get_soil_report` returns `limeStaleStatus` block and tests with availability | source-verified | `src/farmbench/tools/registry/observe.ts` (`get_soil_report` return, `limeStaleStatus(...)`, `soilTestResultAvailable`) |
| `get_nutrient_status` derives sufficiency from persisted pH | source-verified | `src/farmbench/tools/registry/observability.ts` (`nutrientStatus` handler → `nutrientUptakeProfile({ soilPh: field.soil.ph })`) |
| `get_zone_detail` omits zone soil pH | source-verified | `src/farmbench/tools/registry/observability.ts` (`get_zone_detail` return block) |
| No stale-lime alert | source-verified | `src/farmbench/engine/observe-alerts.ts` (`limeStale` computed, only returned as a boolean; no `noticeEnablingTool` branch) |
| Opening soil pH is 6.5 and in the optimal band | source-verified | `src/farmbench/engine/scenario.ts#startingSoil` (`ph: 6.5`), `src/farmbench/engine/soil.ts#PH_OPTIMAL_BAND` (`min: 6, max: 7`) |
