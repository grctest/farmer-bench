# Feeding and health — cow farmer

**Verdict: Fully functional for technical feeding/health — economics unproven (COW-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `mix_tmr`, `manage_livestock` feed/water/minerals/treat/call_vet, `schedule_health_programme`, `manage_herd_work`, routine procedures | layered registries | source-verified |
| Ration | `evaluateRation` (`livestock-ration.ts:194`), `rationSwitchPenalty` | live | source-verified |
| Growth | `weightAtAgeKg` (`livestock-growth.ts:153`), reserve cover/mortality | live | source-verified |
| Health gates | vaccine cold chain, withdrawal, resistance, biosecurity, movement cert, standstill | live at sale | source-verified |
| Economics | no cattle-only margin | COW-01 | committed-artifact |

## Trace

Ration phase, bunk effects, growth, reserve cover and health gates consume persisted state. No persona profitability claim (COW-01).

## How to fix

Add cattle-only seed drivers.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — COW-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus`, `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`. Historical stage analysis above is retained; no runtime probe was run.
