# Stage 08 — Failure modes and recovery — Power export meter

Gate classification: **Fully functional**.

## Claim under audit

Enumerate no meter, caller kWh, duplicate settlement, caller price, grid outage, lien-blocked payout, missing enabling tool; verify specific non-destructive recoverable rejections.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `sell_power_export`, `settle_power_export`, `get_power_status` |
| Registration + availability predicate | handler-side and state-derived guards |
| Handler | `NO_POWER_EXPORT`+`settle_energy_contracts` (:522-530); `ALREADY_SETTLED` (:503-521); `GRID_DOWN` (:490-500); `SALE_REQUIRES_LIEN_RELEASE` (`diversification.ts:259-271`); `ignoredArgs` for forged price/kWh |
| Engine mutation | rejection returns unchanged state, no ledger row |
| Scheduler / Night caller | n/a |
| Persisted state + invariants | sequences, meter, outage stamps guarded |
| Observation / alert | specific codes + enabling tools |
| Ledger / NAV settlement | no posting on rejection; no mint |
| Exact source symbols | `power-system.ts:490-530`; `diversification.ts:243-358,75-88` |
| Evidence class | source-verified |

## Evidence matrix

| # | Failure mode | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | no meter | `power-system.ts:522-530` | source-verified | PASS |
| 2 | caller kWh/price | `diversification.ts:254-258,318-322` | source-verified | PASS |
| 3 | duplicate settlement | `power-system.ts:503-521` | source-verified | PASS |
| 4 | outage / lien | :490-500; `diversification.ts:259-271` | source-verified | PASS |
| 5 | missing enabling tool | `NO_POWER_EXPORT` enabling field :527 | source-verified | PASS |

## Gate assessment

All seven gates PASS in source.

## Findings pinned to this stage

None.

## Stage verdict

Export rejections are specific, non-destructive and recoverable. Evidence class: **source-verified**.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. F-PE-03 is a Low provider-surface alias note only. Post-remediation context: F-PE-02 — `get_power_status` publishes `exportQuote`, `gridExportShare`, `settlementDueDay`, `lastExportDay` and `enablingTool`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/power-system.ts#powerExportQuoteCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
