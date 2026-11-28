# Stage 1 — Orientation

**Verdict: works.** Bin moisture, temperature, dust-fire risk, advisory/loss flags and spoilage hours are observable with an enabling tool. **[source-verified]**

**Design intent.** `lat.md/environmental-systems.md#Worker safety` expects pre-entry safety information; `lat.md/crops.md` expects storage state to be visible.

**Current source trace.**
- `bin-entry.ts#binSafetyStatus` (220-266) returns `binDustFireRisk`, `advisory` (risk > 40), `lossRisk` (risk > 60), `moisturePct`, `grainTemperatureC`, `relativeHumidityPct`, `wetHoldingHours`, `wetHoldingLimitHours`, `grade`, `enablingTool:'bin_entry'`.
- `observe-views.ts` computes `mycotoxinRiskIndex` from persisted lot state (~587, 635, 665) and `binDustFireRisk` for the view (~1607); `observe.ts` types those fields (1156, 1416).
- `tools/registry/operations.ts` imports `binDustFireRisk`, `recordBinEntry`, `binEntryAllowed` and dispatches the entry/status actions (~602-673). `get_bin_safety_status` and `bin_entry` have fallback schema keys. **[committed-artifact]**

**Runtime probe.** `binDustFireRisk({moisturePct:20,wetHoldingHours:24},20,85) = 33.12` (below the 60 loss threshold); a hotter/wetter/longer-held lot saturates near 100. **[runtime-probed]**

**What works / gaps.** Full safety picture before entry plus the enabling tool. Gap: `binSafetyStatus` takes grain temperature/RH as *arguments*, while `performBinEntry:182-189` prefers persisted `lot.grainTemperatureC`/`lot.grainHumidityPct`; the displayed and settled risks can differ. **[source-verified]**

**Fix (Low).** Share one persisted-lot air resolver between `binSafetyStatus` and `performBinEntry`.
