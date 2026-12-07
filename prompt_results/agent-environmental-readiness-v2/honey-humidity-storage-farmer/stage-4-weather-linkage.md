# Stage 4 — Weather linkage

Does actual daily weather drive storage temperature and humidity, or are they caller defaults?

Verdict: **Partially wired.** Weather reaches storage in the nightly engine roll, but not through the agent-facing storage action.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | N/A | Weather is engine-driven. |
| Registration/availability | Live | `relativeHumidityForDay` (`src/farmbench/engine/weather.ts:467-498`). |
| Handler | Live | `advanceHoneyStorage` (`src/farmbench/engine/apiary-quality.ts:310-336`). |
| Engine mutation | Live | `src/farmbench/engine/bees-winter-storage.ts:107-130` passes `wx.relativeHumidityPct` and `wx.tMaxC` into storage. |
| Scheduler/Night caller | Live | Nightly apiary tick. |
| Persisted state/invariants | Live | `storageTempC`, `storageHumidityPct`, `storageDays` persisted (`src/farmbench/engine/bees.ts:1439-1441`). |
| Observation/alert | Live | `observe-views.ts:2775-2780`. |
| Ledger/NAV | Indirect | Grade → lot value. |

## Per-stage trace

- `relativeHumidityForDay` is computed from daily tMin/tMax/precip plus a seeded anomaly, bounded 30–98 (`src/farmbench/engine/weather.ts:467-498`). It is called by the weather resolver (`:443`, `:1384`, `:1919`) and by agronomy (`src/farmbench/engine/agronomy.ts:387`).
- In `settleApiaryWinterAndStorage`, `ambientHumidity = wx.relativeHumidityPct ?? 55` and `ambientTempC = wx.tMaxC` are fed to `advanceHoneyStorage` (`src/farmbench/engine/bees-winter-storage.ts:107-115`), which averages them into the persisted storage climate (`src/farmbench/engine/apiary-quality.ts:322-335`).
- Honey moisture defaults from ambient humidity: `15 + (ambientHumidity - 50) * 0.08`, clamped 14–24 (`bees-winter-storage.ts:118-120`).

## Gap

- The `manage_bees storage` action never reads weather; it uses caller/persisted values (`registry-livestock-bees-storage.ts:33-39`). An agent can therefore overwrite the weather-driven climate between Nights and the next Night will only slowly average it back. See [F35-04](findings-and-fixes.md).
- The prompt's suspected "weather has no effect" gap is **not** confirmed: weather does reach `dryStorageSuitability`/`apiaryStorageQuality` through the nightly roll. It is the action path, not the engine, that bypasses weather.
