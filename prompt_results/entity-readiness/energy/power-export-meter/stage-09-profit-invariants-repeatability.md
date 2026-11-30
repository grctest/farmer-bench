# Stage 09 — Profit, invariants and repeatability — Power export meter

Gate classification: **Technical PASS in source / economics Not established**.

## Claim under audit

Reconcile `metered kWh × 0.5 × 8¢` against posted cash; repeat a second year; confirm the power-continuity NAV bucket is neutral.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `settle_energy_contracts` → `sell_power_export`; `get_power_status` |
| Registration + availability predicate | exposed once per canonical name (alias Low note F-PE-03) |
| Handler | settlement :464-580; credit from energy settlement `diversified-enterprises.ts:838-883` |
| Engine mutation | cash = `round(meter kWh × 8¢/kWh)`; meter reset; exported totals accumulate |
| Scheduler / Night caller | `runTick` (`tick.ts:80`); `postLedgerEntry` (`ledger.ts:141`) |
| Persisted state + invariants | `lastExportYearIndex`, sequences, `exportCreditTotalCents` persist; `assertStateInvariants` (`invariants.ts:115`) |
| Observation / alert | status/observation read persisted meter |
| Ledger / NAV settlement | balanced posting; availabilityFactor bucket documented neutral (no producer) |
| Exact source symbols | `power-system.ts:441-461,464-580`; `diversified-enterprises.ts:280,816`; `scoring.ts:757,968` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | revenue arithmetic | `power-system.ts:459,532-544` | source-verified | PASS |
| 2 | posted cash equals quote | :532-544,551-554 | source-verified | PASS |
| 3 | second-year meter history | `lastExportYearIndex` :569; sequences :571-572 | source-verified | PASS (code path) |
| 4 | availabilityFactor bucket neutral | documented, no producer | source-verified | PASS |
| 5 | fixed-seed 365-day run | none executed | runtime-probed | NOT PROBED |

## Gate assessment

Technical support PASS; Repeatable/economical not runtime-probed; economics not claimed.

## Findings pinned to this stage

F-PE-03 (open, Low, dual provider-visible names). Economics explicitly not claimed.

## Stage verdict

Source supports a repeatable once-only export year; no fixed-seed run was executed. Evidence class: **source-verified** (arithmetic), **runtime-probed: none**.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. F-PE-03 is a Low provider-surface alias note only. Post-remediation context: F-PE-02 — `get_power_status` publishes `exportQuote`, `gridExportShare`, `settlementDueDay`, `lastExportDay` and `enablingTool`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/power-system.ts#powerExportQuoteCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
