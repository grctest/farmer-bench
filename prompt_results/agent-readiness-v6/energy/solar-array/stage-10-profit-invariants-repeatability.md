# Stage 10 — Profit, invariants and repeatability — Solar array

Gate classification: **Technical PASS in source / economics Not established**.

## Claim under audit

Reconcile a fixed-seed year through capital, decommission, generation, floor, export and 8¢/kWh; repeat a second year; verify invariants.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `convert_field_to_energy` → `settle_energy_contracts` → `sell_power_export`; `get_enterprise_status` |
| Registration + availability predicate | all exposed once, phase M/A/E, state-derived |
| Handler | conversion :559-708; settlement :754-896; export `power-system.ts:464-...`; discharge `diversification.ts:675-747` |
| Engine mutation | capital −900,000¢/acre; liability −10%; cash from `max(floor, metered)`; export `metered kWh × 0.5 × 8¢` |
| Scheduler / Night caller | `runTick` (`tick.ts:80`) carries state across tick/year; ledger `postLedgerEntry` (`ledger.ts:141`) |
| Persisted state + invariants | `lastSettledYearIndex`, `lastSettledSolarMjTotal`, `lastSettledKwhGenerated` persist; `assertStateInvariants` (`invariants.ts:115`), `invariants-extra.ts:238,261,273-276` |
| Observation / alert | status and observation read the same persisted truth |
| Ledger / NAV settlement | balanced postings; `computeNav` (`scoring.ts:757`), `scoreFarmRun` (:968) include structures/liability |
| Exact source symbols | above + `diversified-enterprises.ts:87,98,105,280,816` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | capital + 10% decommission path | `diversified-enterprises.ts:87,604-606` | source-verified | PASS |
| 2 | generation→floor→export arithmetic | `diversified-enterprises.ts:800-818`; `power-system.ts:441-461` | source-verified | PASS |
| 3 | second-year settlement persistence | `lastSettledYearIndex` :859, due filter :762-764 | source-verified | PASS (code path) |
| 4 | invariants survive tick/year | `tick.ts:80`; `invariants.ts:115`; `invariants-extra.ts:238-276` | source-verified | PASS |
| 5 | fixed-seed 365-day terminal run | none executed | runtime-probed | NOT PROBED |

## Gate assessment

Technical support PASS in source; Repeatable-and-economical gate is **not runtime-probed**. Neither generic reference profitability nor a constant establishes this entity's profitability.

## Findings pinned to this stage

None. Economics explicitly not claimed.

## Stage verdict

The source supports a repeatable, invariant-safe solar year; no fixed-seed run was executed. Evidence class: **source-verified** (arithmetic), **runtime-probed: none**.
