# Enhancement - ambient-humidity aeration farmer

Re-derived from current source. No original report, source, test, catalog or `lat.md` file was modified. Runtime not re-probed.

## Per-claim disposition

| ID | orig severity | disposition | corrected severity | evidence (file:line) | fix assessment | improved fix (short) |
|---|---|---|---|---|---|---|
| F-52-M1 | Medium | Corrected | Medium | `tools/registry/storage.ts:998-999`, `:1101-1102`; `engine/drying.ts:167-173`; heat: `storage.ts:897-911`, `drying.ts:1494-1502`, `:1509-1523` | Needs improvement | Price the fuel on both dry paths when `persistedDryer` is undefined (or refuse with `enablingTool: 'store_grain'`); do not default heat-damage air to the 60 C ceiling on a dryerless path. |
| F-52-L1 | Low | Corrected | Low | `engine/drying.ts:1703-1750`; sanitising caller `tools/registry/storage.ts:1232-1242`, `:1258-1269` | Valid as written, incomplete scope | Move air resolution, fan rate and exchange rate into the engine (branded `StorageAir`, engine-owned fan rate) rather than only temp/RH. |

## Stage-level claims re-checked

| Claim | Disposition | Evidence |
|---|---|---|
| Humidity is weather-derived and seeded | Confirmed | `engine/weather.ts:467-498`; consumed at `:443-447` |
| Storage air resolves only from weather and echoes overrides | Confirmed | `engine/storage-logistics.ts:276-309`; `tools/registry/storage.ts:1232-1242`, `:1258-1269` |
| Equilibrium and exponential approach are live | Confirmed | `engine/drying.ts:809-824`, `:827-846`, used `:1752-1764` |
| Aeration fan cost is ledgered at 120 c/h | Confirmed | `engine/drying.ts:1765-1777`; `tools/registry/storage.ts:147` |
| Airflow is capped at 24 h/call | Confirmed | `engine/drying.ts:282`, `:1747-1750` |
| Over-drying docks value and forces `heat_damaged` | Confirmed | `engine/drying.ts:1509-1523`; `tools/registry/storage.ts:968-981` |
| Sale-grade gate honours moisture/heat state at every outlet | Confirmed | `engine/drying.ts:970-1010` |
| "Drying is free" without a dryer | Corrected | The drying service fee (`estimate.dryingCostCents`) is still charged at `storage.ts:1000`; only the **fuel** and heat components are zero. |
| No-dryer calls also escape heat damage | Corrected (new consequence, same root cause as F-52-M1) | `effectiveDryingAirTempC(undefined)` returns `MAX_DRYING_AIR_TEMP_C` = 60 (`drying.ts:1494-1502`), and `heatDamageShare` returns 0 at <= 60 C (`:1517-1519`). |

## What changed and why

Both original findings reproduce, but each under-scoped the defect:

- F-52-M1 cited only the full-lot path (`storage.ts:998-999`). The capacity-limited `CAPACITY_EXCEEDED` path repeats the identical `persistedDryer === undefined ? 0 : ...` at `:1101-1102`, so a partial batch is also fuel-free. The heat branch is computed once at `:905-911` from `effectiveDryingAirTempC(asRecord(persistedDryer))`; with no persisted dryer that is exactly the 60 C damage onset, so a dryerless lot can never be heat-docked. The original "dries for free" wording was too strong (the per-bushel drying fee still posts); the fuel-and-heat claim is what holds.
- F-52-L1 named only air temperature/humidity. The same engine entry point also takes `fanCostCentsPerHour` and `exchangeRatePerHour` from the caller (`drying.ts:1706-1709`, `:1765`), so a future caller could aerate for free or accelerate the approach. The weather guarantee still lives only in `aerateStorage`.

## Cross-report notes

- Root causes: **RC2** (storage/quality do not cascade to settlement) and **RC3** (caller trust at an internal boundary).
- Collision risk: charging fuel on the dryerless path changes reference-year economics, because the scripted driver dries harvest lots through `manage_storage` (`lat.md/runner-scripts.md`). Any report that assumes free drying must be reconciled by the RC2 owner before this fix lands. The dry-bean 35 C ceiling path (`cropHeatDamageShare`) is separate and is not regressed by the heat fix.
