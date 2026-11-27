# Stage 3 — Reproduction

**Question:** Do breeding/windows, gestation, calving, colostrum, sync/embryo transfer and cull advice reach persisted newborn/colostrum state through real Night callers without caller-forged gestation or skill?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| Breeding windows and `breedingReady` are engine-owned | `src/farmbench/engine/livestock-breeding.ts` lines 36,44 | source-verified | Pass |
| `advanceGestation` is the single due-date authority | `livestock-breeding.ts#advanceGestation` line 61; `#advanceHerdGestation` line 233 | source-verified | Pass |
| Gestation advances on Night through `advanceReproductionNight` | `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` line 214; called by `engine/labor-system.ts:690` | source-verified | Pass |
| `scheduleSyncProtocol` / `transferEmbryo` are real mutations | `advanced-reproduction.ts` lines 150,314; success/cost constants at lines 65,68 | source-verified | Pass |
| Colostrum and assisted-birth fees are catalog/state-derived | `src/farmbench/engine/livestock-ration.ts#ASSIST_FEES_CENTS` line 1121; routine procedures derive operator skill from state (`routineOperatorSkill`) | source-verified | Pass |
| `cull_advice` / cull price curve | `livestock-breeding.ts#cullValueCents` line 82, `#defaultCullPriceCentsPerHead` line 140 | source-verified | Pass |
| `breedable` accepts cattle | `advanced-reproduction.ts#breedable` line 116 | source-verified | Pass |

## Trace

- **Tools:** `manage_livestock` actions `breed`, `parturition`, `calving`, `pregnancy_check`, `assist_birth`, `colostrum`; `give_colostrum`; `schedule_sync_protocol`; `transfer_embryo`; `cull_advice`.
- **Handler:** layered livestock husbandry/follow-up handlers with `advanceGestation` as the due-date authority; caller-supplied `gestationDays`/`skill` are not trusted (routine-skill fix in `lat.md/remediation-state.md`).
- **Engine mutation:** breeding status, due dates, newborn cohorts, colostrum stamp, allele/genetics records.
- **Night caller:** `advanceReproductionNight` called from `runNightDomainPasses` (`labor-system.ts:690`); sync protocol outcomes resolved there.
- **Observation:** `get_advanced_reproduction_status`, due-date alerts with enabling tools (`advancedReproductionAlerts` line 431).
- **Ledger/NAV:** vet/pregnancy/assist fees post to cash; newborn head/value counted in herd NAV.

## What works

Gestation is advanced by a single engine authority on a live Night pass. The v4 wave-1 fix removed caller-supplied skill for routine procedures, so a low-skill worker cannot bypass `applyRoutineProcedure`. Dystocia assistance and colostrum fees are state/catalog-derived.

## What is broken or missing

The reproduction surface is spread across four tool names and the cow-calf vs feedlot paths use different age/weight bases, so an agent must track which branch it is on. `transferEmbryo` has a fixed 50% success (`EMBRYO_TRANSFER_SUCCESS = 0.5`) and 250,000-cent cost (`EMBRYO_TRANSFER_COST_CENTS`), a large upfront bet with no published payback band. Terminal calving-in-365 is feasible by arithmetic but not runtime-verified.

## Fix

Add a `reproductionPlan` readout to `get_advanced_reproduction_status` with expected calving day, expected replacement heifer value and embryo-transfer payback estimate, labelled as a catalog estimate.

## Regression scenarios

- **Positive:** breed a cow on day 30 → Night advances gestation → calving near the catalog due day → newborn head and colostrum state appear in the herd observation.
- **Negative:** a caller supplies `gestationDays: 1` and `skill: 1`; the engine ignores both and the due date matches the catalog window.
