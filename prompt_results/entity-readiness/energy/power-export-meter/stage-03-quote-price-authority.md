# Stage 03 — Quote and price authority — Power export meter

Gate classification: **Fully functional**.

## Claim under audit

Verify `powerExportQuoteCents` prices the state meter at 8¢/kWh with integer kWh/cents and ignores caller price; quote derived not fixed.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `sell_power_export`/`settle_power_export` accept no price; price/kWh args echoed in `ignoredArgs` |
| Registration + availability predicate | two markets entries with lien gate |
| Handler | `powerExportQuoteCents(state)` reads `power.exportMeterKwh` (:450-453), tariff from catalog (:454-459) |
| Engine mutation | none (quote only) |
| Scheduler / Night caller | n/a |
| Persisted state + invariants | integer meter kWh and credit cents |
| Observation / alert | `exportQuote` disclosed in `get_power_status` (`operations.ts:1040`) |
| Ledger / NAV settlement | quote feeds one settlement posting |
| Exact source symbols | `power-system.ts#powerExportQuoteCents:441-461`; `diversification.ts:254-258,318-322` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | 8¢ buy tariff from state | `power-system.ts:454-459`; `power-system.ts:51` | source-verified | PASS |
| 2 | integer kWh/cents | `power-system.ts:450-453,459` | source-verified | PASS |
| 3 | caller price ignored | `diversification.ts:254-258,318-322` | source-verified | PASS |
| 4 | quote derived from metered kWh | :450-459 | source-verified | PASS (below/above-floor counterfactual not executed) |

## Gate assessment

All seven gates PASS in source.

## Findings pinned to this stage

None.

## Stage verdict

Export quote is state-derived, integer and caller-proof. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. F-PE-03 is a Low provider-surface alias note only. Post-remediation context: F-PE-02 — `get_power_status` publishes `exportQuote`, `gridExportShare`, `settlementDueDay`, `lastExportDay` and `enablingTool`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/power-system.ts#powerExportQuoteCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
