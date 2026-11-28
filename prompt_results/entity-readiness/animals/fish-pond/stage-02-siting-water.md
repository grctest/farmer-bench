# Stage 2 — Pond siting and water

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. FP-01 **fixed**.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| 2000 L/acre/day demand consumed by night tick | `animal-enterprises.ts` (`POND_WATER_L_PER_ACRE_DAY`), `:502-503` | source-verified |
| **Drought-curtailed supply for absent water system (NEW)** | `pondWaterDeliveredL` `animal-enterprises.ts:366-405` (`:375-377`) | source-verified |
| `pondDroughtSeverity` from live weather | `animal-enterprises.ts:350-358` | source-verified |
| Shortage changes health/mortality through persisted state | `animal-enterprises.ts:504-529` | source-verified |
| Siting/water source visible before building | `buildObservation`, pond tools | source-verified |

## Full trace

- **Public tool/schema:** `build_fish_pond` (field/water source); water-right/well tools.
- **Registration/availability:** pond tools require field; water state configurable.
- **Handler:** `advanceAquacultureNight` (`:453`) computes `drought` (`:491`), `deliveredL = pondWaterDeliveredL(...)` (`:503`), `shortage` (`:504-507`).
- **Engine mutation:** health −`shortage*5` (`:512-521`), mortality scaled by stress (`:522-529`), persisted notice.
- **Scheduler/Night:** nightly via `runTick`.
- **Persisted state/invariants:** `healthPct`, `survivalPct`, water state; `state/invariants.ts:104`.
- **Observation/alert:** shortage notices in `buildObservation`.
- **Ledger/NAV:** effect via harvest quality/yield; no direct cash.
- **Exact symbols:** `pondWaterDeliveredL` `animal-enterprises.ts:366`; `pondDroughtSeverity` `:350`; `advanceAquacultureNight` `:453`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

2000 L/acre/day demand real (pass). FP-01 resolved: absent system no longer auto-satisfied under drought (source-verified, commit d65e9624). No caller can declare water adequate (pass). Siting visible before building (pass).
