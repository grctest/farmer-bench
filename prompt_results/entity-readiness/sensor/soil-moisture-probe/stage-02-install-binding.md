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

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **install binding**, the current source is partially functional: `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`. The open item on this stage is MD-01/YM-02 (Duplicate active-sensor installs are not refused). No runtime provider or full test suite was run.
