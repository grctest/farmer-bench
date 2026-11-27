# Stage 1 — Orientation

**Verdict: Works.** Bin moisture, temperature, dust-fire risk, advisory/loss flags and spoilage hours are all observable with an enabling tool.

**Design intent.** `lat.md/environmental-systems.md#Worker safety` expects pre-entry safety information; `lat.md/crops.md` expects storage state to be visible.

**Source-verified trace (S).**
- `engine/bin-entry.ts#binSafetyStatus` (`:220-266`) returns `binDustFireRisk`, `advisory` (risk > 40), `lossRisk` (risk > 60), `moisturePct`, `grainTemperatureC`, `relativeHumidityPct`, `wetHoldingHours`, `wetHoldingLimitHours`, `grade`, `enablingTool:'bin_entry'`.
- `engine/observe-views.ts:586,634,664` compute `mycotoxinRiskIndex` from persisted lot moisture/temperature/wet hours; `:1573` computes `binDustFireRisk` for the observation view. `engine/observe.ts:1138,1398` type the `mycotoxinRiskIndex` fields.
- `tools/registry/operations.ts:19-23` imports `binDustFireRisk`, `recordBinEntry` and `binEntryAllowed`; `:602-646` dispatch the entry and status actions. Fallback schema keys `bin_entry` and `get_bin_safety_status` exist in `tools/input-schema-fallbacks.json`.

**Runtime probe (R).** `binDustFireRisk({moisturePct:20,wetHoldingHours:24},20,85)` → `33.12` (below the 60 loss threshold); the same lot at 25%/30 °C/72 h saturates near 100.

**What works / gaps.** The agent sees the full safety picture before entry and gets the enabling tool name. Gap: `binSafetyStatus` takes grain temperature/RH as *arguments* from the caller; the entry path (`performBinEntry:182-189`) instead prefers persisted `lot.grainTemperatureC`/`lot.grainHumidityPct` with an air fallback, so the status view and the settled risk can use different temperatures.

**Fix.** Have `binSafetyStatus` read persisted lot temperature/humidity first, exactly as `performBinEntry` does (`engine/bin-entry.ts#binSafetyStatus`, share a resolver with `performBinEntry`).
