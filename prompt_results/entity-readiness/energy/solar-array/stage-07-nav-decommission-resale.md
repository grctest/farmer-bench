# Stage 7 — NAV, decommission and resale — Solar array

Gate classification: **Fully functional**.

## Claim under audit

Verify `DIVERSIFIED_RESALE_SHARE = 0.6`, decommission liability and condition reach NAV once, and a converted field drops crop NAV without double-counting the structure.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status` (decommissionLiabilityCents, `diversification.ts:610-611`); `retire_enterprise` target `energy` (:675-747) |
| Registration + availability predicate | `retire_enterprise` one markets entry, requires existing sites |
| Handler | structure row created at conversion with `resaleValueCents = round(capital × 0.6)` (:671); liability stamped (:604-606) |
| Engine mutation | `retire_enterprise` releases payable once and clears structures/fields/sites (:697-747) |
| Scheduler / Night caller | NAV computed in scoring at reflection/record |
| Persisted state + invariants | liability ≥ 0 (`invariants-extra.ts:261`); structure condition drives `structureWriteDownCents` (scoring.ts:285,346) |
| Observation / alert | `decommissionLiabilityCents` in status; `navDeltaCents` in conversion data (:698-705) |
| Ledger / NAV settlement | payable `losses↔accounts_payable` at conversion; release `accounts_payable↔cash` at divestiture |
| Exact source symbols | `diversified-enterprises.ts:264,266,604-606,671,698-705`; `scoring.ts:285,346,757,1484`; `diversification.ts:675-747` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | 60% resale basis | `diversified-enterprises.ts:264,671` | source-verified | PASS |
| 2 | decommission liability reaches NAV | status :610-611; ledger payable; `scoring.ts` ledger basis | source-verified | PASS |
| 3 | condition write-down once | `scoring.ts#structureWriteDownCents:285,346` | source-verified | PASS (SO-02: not via `energyCapacityFactor`) |
| 4 | converted field drops crop NAV | `energyUse` seam suppresses crop stand (:651-656) | source-verified | PASS |
| 5 | decommission discharge seam exists | `retire_enterprise` :675-747 | source-verified | PASS (SO-01 resolved) |

## Gate assessment

All seven gates PASS in source. SO-02 (doc drift) and the resolved SO-01 are recorded in `findings-and-fixes.md`.

## Findings pinned to this stage

SO-02 (open, Low, citation drift); SO-01 (resolved).

## Stage verdict

NAV, liability and resale are single-sourced and the payable is dischargeable. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. SO-02/SO-03 are Low documentation/symbol-path drift only. Post-remediation context: SO-01 — `retire_enterprise` target:energy releases the payable once and clears `energyUse`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
