# Stage 04 — Settlement and once-only posting — Power export meter

Gate classification: **Fully functional**.

## Claim under audit

Verify one cash/receivable posting, specific duplicate rejection, lien guard honoured, no second payment.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `sell_power_export` / `settle_power_export` (`diversification.ts:243-358`) |
| Registration + availability predicate | two names; `powerExportLienBlock` before settlement |
| Handler | `settlePowerExport(state, clock)` (`power-system.ts:464-...`) |
| Engine mutation | cash/other_income posting once (:532-544); meter reset (:564); `exportedKwh`, `exportCreditTotalCents`, `lastExportYearIndex` updated (:565-572) |
| Scheduler / Night caller | tool-driven |
| Persisted state + invariants | sequence guard `ALREADY_SETTLED` (:503-521) |
| Observation / alert | `get_power_status` enabling tool, status codes |
| Ledger / NAV settlement | one balanced posting; cash recomputed (:551-554) |
| Exact source symbols | `power-system.ts#settlePowerExport:464-580`; `diversification.ts:75-88,259-271` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | posts cash once | `power-system.ts:532-544,564` | source-verified | PASS |
| 2 | duplicate rejection | :503-521 | source-verified | PASS |
| 3 | lien guard | `diversification.ts:259-271,323-330` | source-verified | PASS |
| 4 | no second payment | :503-521,571-572 | source-verified | PASS |

## Gate assessment

All seven gates PASS in source.

## Findings pinned to this stage

F-PE-03 (open, Low, dual names share this engine) — not a settlement defect.

## Stage verdict

Export settlement is once-only, lien-guarded and caller-proof. Evidence class: **source-verified**.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. F-PE-03 is a Low provider-surface alias note only. Post-remediation context: F-PE-02 — `get_power_status` publishes `exportQuote`, `gridExportShare`, `settlementDueDay`, `lastExportDay` and `enablingTool`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/power-system.ts#powerExportQuoteCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
