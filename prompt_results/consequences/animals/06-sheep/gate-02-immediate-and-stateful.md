# Gate 2 — Immediate and stateful

**Verdict: Functional.**

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool / schema | `manage_livestock` (`feed`/`water`/`minerals`/`footbath`/`drench`/`treat`), `graze_paddock`, `perform_species_chore`, `shear_wool`, `manage_predation`, `cull_livestock`, `send_to_processing`. |
| Registration / availability | As in Gate 1; all are always-available live handlers once a sheep herd exists. |
| Handler | `manageLivestockHusbandry`, `mineralsFollowup`, `grazePaddock` tool (`housing.ts`), `performSpeciesChore`, `shearWool`, `manage_predation`, `liveAnimalSaleGateBlock`. |
| Engine mutation | The first call writes persisted state before returning: `HerdState.healthPct`, `care.last*`, `minerals`, `copperDoseStamps`, `treatments`, `parasiteProgramme.lastFootbath*`, `woolLastShearYearIndex`, `speciesDetail.last*`, `predation.events`; `PaddockState.parasiteLoad/restDays/residualCm/forageKgHa`; `inventory` lot; `ledger`. |
| Scheduler / Night caller | Immediate on the tool call; the same fields are then read/advanced by `advanceHerdForTick` and the species/predation Night passes. |
| Persisted state | Named fields above survive in the run state; `settleMortality` writes integer head loss and clamped `mortalityDebt` (`[-0.999, 0.999]`). |
| Observation / alert | State is immediately readable in `get_herd_status`, `get_species_status`, `get_observation` (e.g. `careStatus.reasons`, `wool.daysSinceShear`, `minerals` flags, `predationRiskView`). |
| Recovery action | Every immediate mutation has a paired paid recovery (see Gate 7). |
| Buyer / disposal gate | `livestockSaleGate` reads the written state (`treatments`/`disease`/`quarantineUntilDay`) on the next sale attempt. |
| Ledger / NAV | Cost-bearing immediate mutations (`performSpeciesChore`, `footbath`, `drench`, `treat`, vet) post one balanced `ledger.ts` entry; NAV reads through `computeNav` and reflects the cash debit + state change. |
| Exact symbols | `grazing.ts#grazePaddock`; `species-husbandry.ts#performSpeciesChore`; `livestock-nutrition.ts#applyCopperPoisoning`; `livestock-processing.ts#sheepCarcassGradeForHerd`; `livestock-tick-helpers.ts#settleMortality`. |
| Evidence class | **source-verified**. |

## Coverage check

- Immediate persisted effects verified for each required failure:
  - **Grazing neglect**: `grazePaddock` writes `parasiteLoad += 0.05 × days`
    (clamped at 1), resets `restDays = 0`, lowers `residualCm`, and caps
    `forageKgHa` at the degraded ceiling when overgrazed.
  - **Chore neglect / action**: `performSpeciesChore('hoof_check')` stamps
    `speciesDetail.lastHoofCheckDay` + `recordCareTask('foot_trim')`; a
    `parasite_check` stamps `lastParasiteCheckDay` + `recordCareTask('deworm')`;
    each adds `healthDelta` (clamped at 100) and posts one ledger entry.
  - **Copper**: `mineralsFollowup` / feed route write `treatments` (28 d
    withdrawal) and, on the feed route, `copperDoseStamps`; copper poison kills
    `COPPER_POISONING_MORTALITY_SHARE = 0.2` head and posts a vet debit.
    (Direct `minerals` route omits the dose stamp — F-03.)
  - **Wool**: `shearWool` writes `woolLastShearYearIndex` and mints one
    `WOOL-<year>-<herdId>` lot immediately.
  - **Predation**: `installPredatorControl` / `assignGuardian` write control
    records / `guardianHerdIds` immediately; a kill writes a `death` movement.
  - **Sale refusal**: `livestockSaleGate` returns before any head/cash move.
- All immediate effects are persisted (not transient) and visible.

## Gate verdict

**Functional** — every immediate state mutation required by the prompt exists,
persists and is observable; only the copper dose-stamp on the direct `minerals`
route is missing (tracked under F-03).
