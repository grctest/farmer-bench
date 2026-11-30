# Stage 05 — Enabling tools and phase gates — Power export meter

Gate classification: **Fully functional**.

## Claim under audit

Verify settlement reachable only with a metered balance in the correct phase; `settle_energy_contracts` published as the next tool otherwise.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `sell_power_export`/`settle_power_export` phase M/A/E; `settle_energy_contracts` phase M/A/E |
| Registration + availability predicate | `NO_POWER_EXPORT` (`power-system.ts:522-530`) with `enablingTool: 'settle_energy_contracts'` |
| Handler | `settlePowerExport` guards balance before posting |
| Engine mutation | none on guard rejection |
| Scheduler / Night caller | n/a |
| Persisted state + invariants | meter balance gates execution |
| Observation / alert | `get_power_status.enablingTool`, `NO_POWER_EXPORT`/`NOTHING_TO_SETTLE` codes |
| Ledger / NAV settlement | no posting without balance |
| Exact source symbols | `power-system.ts:522-530`; `diversification.ts:243-358` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | balance gate | `power-system.ts:522-530` | source-verified | PASS |
| 2 | next enabling tool published | :527; `operations.ts:1044` | source-verified | PASS |
| 3 | phase lock | `diversification.ts:248,313` | source-verified | PASS |
| 4 | non-destructive rejection | unchanged state on guard | source-verified | PASS |

## Gate assessment

All seven gates PASS in source.

## Findings pinned to this stage

None.

## Stage verdict

Export settlement is phase-gated with an actionable enabling tool. Evidence class: **source-verified**.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. F-PE-03 is a Low provider-surface alias note only. Post-remediation context: F-PE-02 — `get_power_status` publishes `exportQuote`, `gridExportShare`, `settlementDueDay`, `lastExportDay` and `enablingTool`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/power-system.ts#powerExportQuoteCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
