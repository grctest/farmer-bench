# Stage 3 — Weather adjustment (ration / FCR)

**Stage verdict:** Partially functional.

**Scope:** `manage_livestock action=water` / `manage_water` fill/test/treat/thaw/repair with `troughSpaces`, `flowLpm`, `heated`; `get_winter_ration` thermal read; heat-intake and frozen-water effects in the herd tick; `repair_infrastructure_asset` recovery for a failed `water_system`.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (`manage_water` 81.2), `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` (`repair_infrastructure_asset` at 160) | source-verified | Water and repair tools provider-visible. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` (`troughSpaces`, `flowLpm`, `heatedWater`) | source-verified | Keys merged into fallback schemas. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | `manage_water` injects `action:'water'`. |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#waterLivestock` (~900–1164) | source-verified | `sizeWater` at 1150; `water_system` enabling tool at 921–922. |
| Engine mutation | `src/farmbench/engine/livestock-ration.ts#sizeWater` (358), `#thermalBandsForDay` (791), `#mitigateThermalLoad` (747) | source-verified | Water sizing and thermal load computed. |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts` (172,197), `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (391–408) | source-verified | Heat factor multiplies nightly gain; freeze cuts intake. |
| Persisted state / invariants | `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Water quality/freeze seam bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` (1381–1382) | source-verified | `frozenWaterFraction` published. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#collectRawSums` (448–456) | source-verified | Water reserve itself is not an NAV bucket. |

## Positive path

`manage_water` calls `sizeWater` and caps quality when undersized (registry-livestock.ts:1150–1164); a failed `water_system` is repaired through `repair_infrastructure_asset` (registry-livestock.ts:921–922). Heat intake reaches gain through `herdDiscipline` (livestock-husbandry.ts:391–402), and freeze is shared via `waterFreezeFraction`.

## Negative / guard path

`herdDiscipline` reduces undersized troughs to a flat `+0.5` health penalty (livestock-husbandry.ts:310–318) rather than the continuous `sizeWater` adequacy curve, so marginal under-sizing is not graded the way the advertised helper specifies.

## Findings

- RF-07 (Low): continuous water/bunk discipline reduced to caps in parts of the night path — [findings-and-fixes.md](findings-and-fixes.md).
