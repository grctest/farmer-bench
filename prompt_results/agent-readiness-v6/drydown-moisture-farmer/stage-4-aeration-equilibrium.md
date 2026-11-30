# Stage 4 — Aeration and equilibrium

**Verdict:** Partially functional. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `storage.ts#manage_storage action=aerate:1534`, M/A/E | one entry | source-verified |
| Reachable | `lotId`, `airflowHours`, `exchangeRatePerHour`, `relativeHumidityPct` admitted | caller RH ignored in `ignoredArgs` | source-verified |
| Executed | `aerateStorage:982` → `drying.ts#aerateGrainLot:1228` | live mutation | source-verified |
| Effective | `#aerationEquilibriumMoisturePct:642` from `storageAirForDay` | persisted metadata | source-verified |
| Observable | `airSource`, equilibrium in response | visible | source-verified |
| Settled | fan cost in ledger; invariants | source-verified |
| Repeatable | `estimate` advisory vs `aerate` mutation distinguished | source-verified |

## Complete trace

`storageAirForDay` (`storage-logistics.ts:213-243`) is the sole humidity authority, seeded from weather; caller RH is reported in `ignoredArgs` (`storage.ts:1018-1026`). `resolveAerationHumidity` (`harvest-moisture.ts:323`) is a definition-only helper (V31-01), whose comment documents the opposite precedence (V31-03). Findings: V31-01, V31-03 (both Low).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`, `src/farmbench/engine/calibrated-weather.ts#majorFloodTrafficabilityDays`. Historical stage analysis above is retained; no runtime probe was run.
