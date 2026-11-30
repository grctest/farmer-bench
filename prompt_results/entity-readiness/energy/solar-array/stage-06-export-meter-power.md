# Stage 6 — Export meter and power — Solar array

Gate classification: **Fully functional**.

## Claim under audit

Verify the 50% export share, meter credit, quote at 8¢, once-only settlement and no caller override.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `sell_power_export` (canonical) and `settle_power_export` (alias), `diversification.ts:243-358`; both ignore `priceCents`/`tariffCentsPerKwh`/`exportKwh` |
| Registration + availability predicate | two markets entries (see F-PE-03 in power-export folder), lien gate `powerExportLienBlock` (:75-88) |
| Handler | `settlePowerExport(state, clock)` with no price from args |
| Engine mutation | `creditPowerExportMeter` called from settlement (`diversified-enterprises.ts:838-883`); exportMeterKwh reset to 0 after settlement (`power-system.ts:564`) |
| Scheduler / Night caller | tool-driven |
| Persisted state + invariants | `exportCreditSequence`, `lastExportSequence`, `exportedKwh`, `exportCreditTotalCents` bound in state |
| Observation / alert | `get_power_status` publishes `exportQuote`, `gridExportShare`, `settlementDueDay`, `enablingTool` (`operations.ts:1040-1044`) |
| Ledger / NAV settlement | one cash/other_income posting (`power-system.ts:532-544`); `GRID_DOWN` and `ALREADY_SETTLED` guards (:490-521) |
| Exact source symbols | `diversified-enterprises.ts:280,816`; `power-system.ts:369,441,464,490-572` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | 50% export share | `diversified-enterprises.ts:280,816` | source-verified | PASS |
| 2 | quote from state meter | `power-system.ts:441-461` | source-verified | PASS |
| 3 | settlement books once | `power-system.ts:501-544,564` | source-verified | PASS |
| 4 | lien + outage gates | `diversification.ts:75-88,259-271`; `power-system.ts:490-500` | source-verified | PASS |
| 5 | caller cannot override price/KWh | `diversification.ts:254-258,318-322` | source-verified | PASS |

## Gate assessment

All seven gates PASS in source. The dual-name alias is a Low cross-cutting note tracked in the power-export-meter folder (F-PE-03), not an economic or state defect.

## Findings pinned to this stage

None.

## Stage verdict

Export crediting is state-derived, caller-proof and once-only. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. SO-02/SO-03 are Low documentation/symbol-path drift only. Post-remediation context: SO-01 — `retire_enterprise` target:energy releases the payable once and clears `energyUse`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
