# Stage 02 — Meter crediting from an upstream site — Power export meter

Gate classification: **Fully functional**.

## Claim under audit

Verify `creditPowerExportMeter` is called by `settleEnergyContracts` with the metered share; no double credit; no caller kWh/share.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `settle_energy_contracts` (`diversification.ts:203-241`), no kWh/share argument |
| Registration + availability predicate | one markets entry; requires converted sites (`NO_ENERGY_SITES`) |
| Handler | state weather → settlement → `creditPowerExportMeter` when `exportKwh > 0` (`diversified-enterprises.ts:838-883`) |
| Engine mutation | `exportKwh = round(kwhGenerated × 0.5)` (:816); credit meter (:369, increments `exportCreditSequence` :403) |
| Scheduler / Night caller | tool-driven |
| Persisted state + invariants | `exportMeterKwh`, `exportCreditSequence`, `lastExportSequence` |
| Observation / alert | `get_power_status` discloses meter/quote |
| Ledger / NAV settlement | energy cash posting separate from export settlement |
| Exact source symbols | `diversified-enterprises.ts:280,816,838-883`; `power-system.ts:369-410` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | credit from settlement | `diversified-enterprises.ts:881-883` | source-verified | PASS |
| 2 | same kWh not credited twice | `power-system.ts:501-521` | source-verified | PASS |
| 3 | no caller kWh/share | `diversification.ts:211-227` | source-verified | PASS |
| 4 | consumes site settlement truth | :816,838-883 | source-verified | PASS |

## Gate assessment

All seven gates PASS in source.

## Findings pinned to this stage

None.

## Stage verdict

Meter credit derives from persisted site settlement and is sequence-guarded. Evidence class: **source-verified**.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. F-PE-03 is a Low provider-surface alias note only. Post-remediation context: F-PE-02 — `get_power_status` publishes `exportQuote`, `gridExportShare`, `settlementDueDay`, `lastExportDay` and `enablingTool`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/power-system.ts#powerExportQuoteCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
