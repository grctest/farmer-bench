# Stage 2 — Install and binding

Verifies one probe binds to one real field with a unique id.

| Claim | Evidence | Class |
|---|---|---|
| Binding helper | `engine/info-sensors.ts#createInstalledSensor:119-142` stamps `sensorId`, `fieldId`, `kind`, expiry, `noiseMultiplier` | source-verified |
| Field requirement | `#sensorAppliesToField:111-116` requires fieldId for `coverageAcres !== null` | source-verified |
| Field existence checked in handler | `buy_sensor` rejects `UNKNOWN_FIELD` (`info-economy.ts:300-311`) | source-verified |
| Unique id | `SEN-<sensorId>-<year>-<day>-<n>` (`:339`), `MAX_SENSORS` cap | source-verified |
| Duplicate/unbound install fails | unbound → `VALIDATION_ERROR`; unknown field → `UNKNOWN_FIELD`; no partial state | source-verified |
| Helper lacks state-aware check | `sensorAppliesToField` accepts any non-null id — SM-02 | source-verified |

**Trace:** `buy_sensor` → field check → `createInstalledSensor` → info + sensor seams → `get_sensors`. All rejections precede `payCash`.
**Verdict:** PARTIAL — SM-02 (public path safe; helper weaker).
