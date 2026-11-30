# Stage 2 — Field conversion and structure — Solar array

Gate classification: **Fully functional**.

## Claim under audit

Verify `convertFieldToEnergy` refuses a live crop or duplicate `energyUse`, posts capital and 10% decommission, creates a structure with the `energyUse` seam, is idempotent and posts nothing on failure.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `convert_field_to_energy`, `diversification.ts:131-201`; hand-written schema admits `technology`, `fieldId`/`field_id`, `acres`, `dry_run` |
| Registration + availability predicate | one entry, domain markets, phase M/A/E; `isEnergyTechnology` gate |
| Handler | `diversification.ts:172-199` → `convertFieldToEnergy` |
| Engine mutation | capital `equipment↔cash`; decommission `losses↔accounts_payable`; field `energyUse`; structure row; site record |
| Scheduler / Night caller | none — synchronous conversion |
| Persisted state + invariants | site count ≤ 20 (`invariants-extra.ts:238`), liability ≥ 0 (:261) |
| Observation / alert | specific codes `FIELD_HAS_CROP`+`terminate_crop`, `ALREADY_CONVERTED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`+`borrow_operating_line` |
| Ledger / NAV settlement | two balanced `postLedgerEntry` calls (:607-632); cash recomputed from ledger (:675-678) |
| Exact source symbols | `diversified-enterprises.ts#convertFieldToEnergy:559-708` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | refuse standing crop | `diversified-enterprises.ts:571-577` | source-verified | PASS |
| 2 | refuse duplicate conversion | `diversified-enterprises.ts:578-580` | source-verified | PASS |
| 3 | capital + 10% decommission posted | `diversified-enterprises.ts:604-632` | source-verified | PASS |
| 4 | structure with `energyUse` seam | `diversified-enterprises.ts:648-673` | source-verified | PASS |
| 5 | failure posts nothing | early returns precede ledger (:567-602) | source-verified | PASS |

## Gate assessment

All seven gates PASS in source. Idempotence is the `energyUse`/duplicate guard; a failed conversion returns before any ledger write.

## Findings pinned to this stage

None.

## Stage verdict

Conversion is guarded, posts once and persists the seam. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. SO-02/SO-03 are Low documentation/symbol-path drift only. Post-remediation context: SO-01 — `retire_enterprise` target:energy releases the payable once and clears `energyUse`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
