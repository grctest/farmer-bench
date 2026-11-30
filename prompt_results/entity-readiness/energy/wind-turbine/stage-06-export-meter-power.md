# Stage 6 — Export meter and power — Wind turbine

Gate classification: **Fully functional**.

## Claim under audit

Verify 50% export share, meter credit, 8¢ quote, once-only settlement, no caller override.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `sell_power_export` / `settle_power_export` (`diversification.ts:243-358`), caller price/kWh ignored |
| Registration + availability predicate | two markets entries; lien gate `powerExportLienBlock` (:75-88) |
| Handler | `settlePowerExport(state, clock)` |
| Engine mutation | `creditPowerExportMeter` from settlement (`diversified-enterprises.ts:838-883`); meter reset (`power-system.ts:564`) |
| Scheduler / Night caller | tool-driven |
| Persisted state + invariants | export sequences, exportedKwh, credit totals |
| Observation / alert | `get_power_status` quote/share/due day (`operations.ts:1040-1044`) |
| Ledger / NAV settlement | one cash posting; `GRID_DOWN`/`ALREADY_SETTLED` guards |
| Exact source symbols | `diversified-enterprises.ts:280,816`; `power-system.ts:369,441,464,490-572` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | 50% share | `diversified-enterprises.ts:280,816` | source-verified | PASS |
| 2 | quote from state meter | `power-system.ts:441-461` | source-verified | PASS |
| 3 | once-only posting | `power-system.ts:501-544,564` | source-verified | PASS |
| 4 | lien/outage gates | `diversification.ts:75-88`; `power-system.ts:490-500` | source-verified | PASS |
| 5 | caller cannot override | `diversification.ts:254-258,318-322` | source-verified | PASS |

## Gate assessment

All seven gates PASS in source. Dual-name alias is a Low cross-cutting note (power-export folder F-PE-03).

## Findings pinned to this stage

None.

## Stage verdict

Wind export crediting is state-derived, caller-proof and once-only. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. WI-02 remains Medium; applied multiplier absent from status. Post-remediation context: WI-01 — `retire_energy` releases the payable once, clears `energyUse` and removes site records. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`, `src/farmbench/engine/weather.ts#dailyWeather`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
