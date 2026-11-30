# Stage 01 — Identity and metering authority — Power export meter

Gate classification: **Fully functional**.

## Claim under audit

Verify no purchasable export site, 8¢ export/buy tariffs, 50% share, state-derived meter in status.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_power_status`, `get_enterprise_status`, `sell_power_export`, `settle_power_export` |
| Registration + availability predicate | one status entry each; convert field only solar/wind |
| Handler | `operations.ts:1001-1055`, `diversification.ts:497-615` |
| Engine mutation | none (read-only status) |
| Scheduler / Night caller | n/a |
| Persisted state + invariants | `power.exportMeterKwh` bounded in state |
| Observation / alert | `exportQuote`, `gridExportShare`, `settlementDueDay` (:1040-1042) |
| Ledger / NAV settlement | n/a |
| Exact source symbols | `diversified-enterprises.ts:77`; `power-system.ts:48,51`; `diversified-enterprises.ts:280`; `operations.ts:1040-1042` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | technologies solar/wind only | `diversified-enterprises.ts:77` | source-verified | PASS |
| 2 | 8¢ export / 8¢ buy | `power-system.ts:48,51` | source-verified | PASS |
| 3 | 50% export share | `diversified-enterprises.ts:280` | source-verified | PASS |
| 4 | meter from state | `operations.ts:1040`; `power-system.ts:450-453` | source-verified | PASS |

## Gate assessment

All seven gates PASS in source. No field-conversion asset exists for the meter.

## Findings pinned to this stage

None.

## Stage verdict

The meter is state-derived financial state with catalog-backed tariffs. Evidence class: **source-verified**.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. F-PE-03 is a Low provider-surface alias note only. Post-remediation context: F-PE-02 — `get_power_status` publishes `exportQuote`, `gridExportShare`, `settlementDueDay`, `lastExportDay` and `enablingTool`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/power-system.ts#powerExportQuoteCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
