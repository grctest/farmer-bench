# Stage 07 — Observation and alerts — Power export meter

Gate classification: **Fully functional**.

## Claim under audit

Verify status/observation disclose metered kWh, share, price, receivable and settlement due date.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_power_status` (`operations.ts:1001-1055`), `get_enterprise_status`, `get_observation` |
| Registration + availability predicate | read-only, provider-visible |
| Handler | status builds power block + export quote (:1028-1054) |
| Engine mutation | none |
| Scheduler / Night caller | per-tick observation assembly |
| Persisted state + invariants | read-only |
| Observation / alert | `exportQuote` (:1040), `gridExportShare` (:1041), `settlementDueDay` (:1042), `lastExportDay` (:1043), `enablingTool` (:1044); `energyExport` slice (`observe-views.ts:787-798`) |
| Ledger / NAV settlement | n/a |
| Exact source symbols | `operations.ts:1001-1055`; `observe-views.ts:787-798`; `diversification.ts:558-559` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | metered kWh + price | `operations.ts:1040`; `observe-views.ts:790-792` | source-verified | PASS |
| 2 | export share | `operations.ts:1041`; `diversification.ts:559` | source-verified | PASS |
| 3 | due date | `operations.ts:1042` | source-verified | PASS |
| 4 | receivable/credit | `observe-views.ts:792`; `power-system.ts:566-568` | source-verified | PASS |
| 5 | next enabling tool | `operations.ts:1044` | source-verified | PASS |

## Gate assessment

All seven gates PASS in source. F-PE-02 (prior status gap) resolved.

## Findings pinned to this stage

F-PE-02 (resolved). No open finding.

## Stage verdict

Export meter state is fully disclosed. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. F-PE-03 is a Low provider-surface alias note only. Post-remediation context: F-PE-02 — `get_power_status` publishes `exportQuote`, `gridExportShare`, `settlementDueDay`, `lastExportDay` and `enablingTool`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/power-system.ts#powerExportQuoteCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
