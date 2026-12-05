# 96 Stage 2 — Zone setup

| Gate | Evidence |
|---|---|
| Exposed | Define-zones tool (`advanced-systems.ts:2120-2226`, `phase:'*'`, schema plan items `Z-[0-9]{2}` + acres required) → `createFieldZones` (`advanced-systems.ts:2205`). |
| Bounds | `FIELD_ZONES_MIN=1`, `FIELD_ZONES_MAX=6` (`field-zones.ts:31-34`), `ZONE_ACRES_TOLERANCE=0.01` (`:40`), `zoneAcresTotal` (`:45-54`) + headland remainder. |
| Validity | `assertFieldZones` (`field-zones.ts:72+`): unique ids, positive acres, slope/drainage/yieldPotential bands, acres sum vs parent field within tolerance. Tool-level refusal seam `zoneDefinitionRefusal` with enablingTool (`advanced-systems.ts:2108-2118`). |
| Builders | Sample-based path (`buildFieldZonesFromSamples` via `parseZoneDefinitions`, `:2199`) and explicit plan both commit through the single atomic writer `createFieldZones` (`:2205`). |

**Stage verdict: Functional (source).**
