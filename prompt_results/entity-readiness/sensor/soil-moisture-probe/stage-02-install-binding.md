# Stage 2 — Install and binding

Verifies one probe binds to one real field with a unique id and unbound/duplicate installs fail non-destructively.

| Claim | Evidence | Class |
|---|---|---|
| Binding helper | `engine/info-sensors.ts#createInstalledSensor:119-142` copies `sensor.kind`, `fieldId`, cost and noise from the catalog row | source-verified |
| Field assignment required | `sensorAppliesToField:111-116` returns false only when a field device has null `fieldId` | source-verified |
| Field existence checked by handler | `tools/registry/info-economy.ts:301-312` returns `UNKNOWN_FIELD` before any cash debit | source-verified |
| Unique id | `SEN-<sensor>-<year>-<day>-<seq>` from `info.sensors.length` (`:340`) | source-verified |
| Helper does not validate existence | `sensorAppliesToField` accepts any non-null id; direct engine callers could bind a ghost field — SM-02 | source-verified |
| Cap and cash gate | `MAX_SENSORS` (`:314`), `INSUFFICIENT_FUNDS` (`:322`) | source-verified |

**Trace:** `buy_sensor` → field check → `createInstalledSensor` → state write. The public path is safe; the helper boundary is weaker.
**Verdict:** PARTIAL — SM-02.
