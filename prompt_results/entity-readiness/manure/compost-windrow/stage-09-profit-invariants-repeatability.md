# Stage 9 — Profit, invariants and repeatability

_Evidence as of 2026-12-29. Seed `compost-windrow-audit-2026`, ruleset `standard`, standard opening (60 layers, Home Place 40 ac), horizon 365 days. Source-only; no runtime probe, so this stage is **not runtime-verified**._

## Verdict

**Not runtime-verified.** Invariants, NAV settlement, condition wear and year-rollover persistence are all source-wired, and the mass ledger is consistent. There is no fixed-seed 365-day run, so terminal-state and repeatability behaviour are not claimed. Source-derived arithmetic points to a **negative** economic result for the compost cycle at the opening scale because the amendment path charges 4,200 c/acre regardless of how little compost is returned.

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| Mass invariants enforced on every tool result | Pass | `assertManureStorageMassConservation` (`state/manure-invariants.ts:322-375`) and `assertManureStorageState` (`state/invariants-extra.ts:1500`) registered in `assertStateInvariants` (domain 'manure storage', `state/invariants.ts:205-209`) and called by the dispatcher (`dispatcher.ts:1660`) — source-verified |
| Facility NAV is carried once | Pass | `manureFacilityNavValueCents` = registration cost × condition/100 (`scoring-nav-helpers.ts:54-66`); included in `structures` and exposed as `manureFacilityNavCents` without double counting (`scoring.ts:882-890`, `:964`, `:1102`) — source-verified |
| Condition decays across the year | Pass | `structuresWearNight` reduces `conditionPct` by 0.5 on every 30th day (`finance/structure-wear-night.ts:15-45`); NAV follows — source-verified |
| Ledger posts once per event | Pass | registration, overflow, haul, cure labour and amendment each post once; `manureOverflowMarks`/`saleSettled`/`curedOnYearIndex` guard repeats — source-verified |
| State survives the year boundary | Pass | `extendedSystems` survives `clock.ts:140`; windrows, ledger and condition persist — source-verified |
| Second cycle works (source) | Partial | after apply the windrow is removed and a new one can be built; a new farm-year doesn't reset levels. Reachable in source, but unexercised (no probe) and the sheep/dog trap (CW-01) can block the slot for the rest of the run — source-verified |
| No harness fault on the normal path | Pass (source) | handlers return `{ ok:false, code }` rather than throwing for expected failures; invariant throws are converted to `VALIDATION_ERROR` (`dispatcher.ts:1660-1676`) — source-verified |
| Fixed-seed 365-day terminal state | Not verified | no probe performed; prompt authorisation not granted |
| Technical support vs economic viability separated | Pass | below — technical wiring is mostly source-verified; economics is arithmetic only |

## Source-derived economics (not a probe)

Assumptions: standard opening, 60 layers, 40-acre field, no starting storage seam, no new herd purchase.

| Line | Value | Source |
|---|---|---|
| Daily manure | 60 × 0.025 = **1.5 kg/day** | `manure-storage.ts:525`; `calibrated-livestock.ts:103` |
| Annual manure | **547.5 kg/year** | arithmetic |
| Store registration (1,000 kg stockpile) | 1,000 × 0.4 = **400 c** | `manure-storage.ts:309-316` |
| Windrow build after ~300 days | 500 kg feedstock → 275 kg finished, 225 kg lost | `COMPOST_FINISHED_SHARE` 0.55 |
| Turn labour (3 turns) | 4.5 h owner budget at the tool | `COMPOST_TURN_LABOUR_HOURS` 1.5 |
| Cure cash charge | (4.5 + 2) h × 2,168 c/h = **14,092 c** | `advanceManureStorageNight`, `COMPOST_LABOUR_CENTS_PER_HOUR` |
| Soil-amendment charge | 40 ac × 4,200 c/ac = **168,000 c** | `applySoilAmendment`; `soil_amendment.json` |
| Total cycle cost (excl. registration) | **≈ 182,092 c (≈ $1,820.92)** | arithmetic |
| Amendment N credit | 18 kg/ha × 16.19 ha ≈ **291 kg N** | `AMENDMENT_PROFILES.compost.nitrogenCreditKgHa` |
| Raw feedstock N/P/K | ≈ 0.36 kg N/ha (negligible) + P/K | `calculateManureNutrients` |
| Illustrative N value at ~$1.21/kg N | ≈ **35,300 c** | external reference (not engine) |
| Net on the amendment path | **≈ −147,000 c** | arithmetic |
| Export alternative (547.5 kg at 2 c/kg) | 1,095 c revenue minus 185 c/km freight; break-even ~5.9 km | `soil_amendment.json`/`livestock.json`; `freight.ts:17` |

The dominant term is the **mass-independent 4,200 c/acre amendment charge** (CW-06): a 1-kg windrow and a 10,000-kg windrow on a 40-acre field both cost 168,000 c. The regulation/overflow side is small in comparison. Therefore the entity is **technically wired but economically negative at opening scale**, and the only positive outlet (haul-sale) requires a 22,680 kg truckload (`MANURE_KG_PER_LOAD`) that the 60-layer opening cannot reach in one season.

## Repeatability caveats

- A windrow built after day ~305 cannot cure within the 365-day horizon (needs 60 days age): the latest safe build day is ~305, and the last viable third turn ~day 283.
- With the 12-windrow cap active across years and only `apply` able to remove a windrow, a single CW-01 stranded windrow permanently consumes one slot.
- The 24-haul cap resets per `yearIndex` via `haulsForYear`, so export capacity is repeatable year to year.

## Complete trace

- **Public tool / action and exact schema:** `manage_manure` (all actions), `get_mmp_status`, `get_observation`.
- **Registration and availability predicate:** phase `M/A/E` (mutations); observation always available.
- **Handler:** `manureStorageToolEntries`.
- **Engine mutation:** `manure-storage.ts` (all flows); `advanceManureStorageNight` in `finance-system.ts`.
- **Scheduler / Night caller:** `finance-system.ts:184`; `structuresWearNight`.
- **Persisted state and invariants:** `extendedSystems.manureStorage` + `massLedger` + `manureStorageLastHerdKg`; `assertManureStorageState`, `assertManureStorageMassConservation`.
- **Observation / alert:** `manureReadiness`, `manureAlerts`.
- **Ledger / NAV settlement:** `manureFacilityNavValueCents` → structures; `complianceLiabilityNavValueCents` → obligations.
- **Exact source symbols:** `manureFacilityNavValueCents`, `structuresWearNight`, `assertManureStorageMassConservation`, `haulsForYear`, `MANURE_KG_PER_LOAD`.
- **Evidence class:** source-verified; committed tests (`tests/unit/engine/manure-storage.test.ts`, `tests/unit/manure-compliance.test.ts`) assert invariants and the cure path (not executed here). Arithmetic is derived, not probed.

## Findings referenced

- **CW-01 [High]** — stranded windrow consumes the cap permanently.
- **CW-06 [Medium]** — mass-independent amendment price drives the negative economics.
- **CW-08 [Medium]** — MMP exposure cannot bite in year 0.

## What would change the verdict

A fixed-seed 365-day dispatcher run (build → 3 turns → cure → apply, repeat) reaching a terminal state with clean invariants would let Stage 9 claim **runtime-verified**; a mass-scaled amendment charge would change the economic conclusion.
