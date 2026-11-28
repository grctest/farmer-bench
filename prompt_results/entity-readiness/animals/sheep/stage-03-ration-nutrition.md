# Stage 3 — Ration and nutrition (the copper trap)

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Findings SH-01 (Medium); SH-02 **fixed**.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `SPECIES_RATIONS.sheep`: required `['hay']`, substitutes `['silage','sheep-mineral']`, forbidden `['mineral-mix']` | `engine/livestock-ration.ts:78-83` | source-verified |
| Cattle mineral-mix rejected: `FORBIDDEN_COMPONENT`, multiplier 0.5 | `livestock-ration.ts:221-237` | source-verified |
| Copper constants 160 mg/kg, 50 mg toxic, 20% mortality, 28-day withdrawal, 5000+750/head vet | `engine/livestock-nutrition.ts:63-79` | source-verified |
| Copper toxicity assessed at feed (`assessFeedHazard` → `COPPER_TOXICITY`, health −12) | `livestock-ration.ts:313-344` | source-verified |
| Tick applies persisted mineral choice; wrong mineral costs health | `engine/livestock-tick.ts:1086`, `:1097` | source-verified |
| **Pre-feed copper alert now in observation** | `engine/observe-alerts.ts:1875-1895` via `observe.ts:2377` | source-verified |
| 5 L water/head/day consumed | `catalog/data/animals/animals.json:77-94`, `engine/livestock-tick.ts` | source-verified |

## Full trace

- **Public tool/schema:** `manage_livestock action=minerals` (`mineral` product id `sheep-mineral` vs `mineral-mix`); `assess_copper_risk` read/consult tool.
- **Registration/availability:** livestock-domain tools; mineral bin must exist; disclosure tool reachable before dosing.
- **Handler:** `assessFeedHazard` (`livestock-ration.ts:313`) returns `COPPER_TOXICITY` for a forbidden SKU; `evaluateRation` (`:194`) marks forbidden lots incomplete; copper dose path `applyMineralTick` (`livestock-nutrition.ts`) stamps toxicity, withdrawal and vet fee.
- **Engine mutation:** toxicity state, `withdrawalTicksRemaining`, health/mortality at tick (`livestock-tick.ts:1086/:1097`); vet cost via ledger.
- **Scheduler/Night:** nightly mineral/dose processing in `advanceHerdForTick` through `runTick` (`engine/tick.ts:80`).
- **Persisted state/invariants:** mineral selection, dose stamps (`MAX_COPPER_DOSE_STAMPS=16`), withdrawal ticks, health; bounded by `state/invariants.ts:104`.
- **Observation/alert:** NEW `domainAlert` for a sheep herd + `mineral-mix` lot names safe product and enabling tool (`observe-alerts.ts:1875-1895`); this resolves SH-02. `assessCopperRisk` (`livestock-nutrition.ts:615`) reachable via `registry-livestock-followups.ts:1159`.
- **Ledger/NAV:** vet 5000 + 750/head posts once; health loss lowers herd value (`scoring.ts`).
- **Exact symbols:** `COPPER_MG_PER_KG_CATTLE_MINERAL` `:63`; `COPPER_TOXIC_MG_PER_HEAD` `:65`; `COPPER_TOXICITY_WITHDRAWAL_DAYS` `:75`; `COPPER_POISONING_VET_BASE_CENTS` `:77`; `COPPER_POISONING_VET_PER_HEAD_CENTS` `:79`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Hay adequate, cattle mineral-mix forbidden (pass). Copper math at tick, ledger vet fee and 28-day sale block live (pass). `buildObservation` now warns before feeding (SH-02 resolved). Sheep-mineral "required" claim over-stated (SH-01). Ration-switch penalty live (`livestock-ration.ts:380`, `livestock-husbandry.ts:372`).
