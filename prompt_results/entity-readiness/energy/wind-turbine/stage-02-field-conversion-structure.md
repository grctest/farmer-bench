# Stage 2 — Field conversion and structure — Wind turbine

Gate classification: **Fully functional**.

## Claim under audit

Verify guarded conversion, capital + 10% decommission, structure with `energyUse` seam, idempotence, no posting on failure.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `convert_field_to_energy` (`diversification.ts:131-201`), hand-written schema admits `technology`, field id aliases, `acres` |
| Registration + availability predicate | one markets entry; `isEnergyTechnology` gate |
| Handler | `diversification.ts:172-199` → `convertFieldToEnergy` |
| Engine mutation | capital `equipment↔cash`; decommission `losses↔accounts_payable`; field `energyUse`; structure; site record |
| Scheduler / Night caller | none |
| Persisted state + invariants | site count ≤20, liability ≥0 (`invariants-extra.ts:238,261`) |
| Observation / alert | `FIELD_HAS_CROP`+`terminate_crop`, `ALREADY_CONVERTED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`+`borrow_operating_line` |
| Ledger / NAV settlement | two balanced postings (:607-632) |
| Exact source symbols | `diversified-enterprises.ts#convertFieldToEnergy:559-708` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | refuse standing crop | :571-577 | source-verified | PASS |
| 2 | refuse duplicate conversion | :578-580 | source-verified | PASS |
| 3 | capital + 10% decommission | :604-632 | source-verified | PASS |
| 4 | structure + `energyUse` seam | :648-673 | source-verified | PASS |
| 5 | failure posts nothing | early returns :567-602 | source-verified | PASS |

## Gate assessment

All seven gates PASS in source.

## Findings pinned to this stage

None.

## Stage verdict

Wind conversion is guarded and posts once. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. WI-02 remains Medium; applied multiplier absent from status. Post-remediation context: WI-01 — `retire_energy` releases the payable once, clears `energyUse` and removes site records. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`, `src/farmbench/engine/weather.ts#dailyWeather`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
