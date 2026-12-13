# Gate 2 — Immediate and stateful

**Verdict: pass (source-verified).** Each trigger writes a persisted field on `HerdState`,
the care ledger, the mineral seam, the paddock, the predator seam or a treatment record
before any downstream consequence is read.

## First persisted mutation per trigger

| Trigger | First material mutation | Exact source symbol | Persistence site |
|---|---|---|---|
| Graze without rest | paddock `restDays: 0`, `parasiteLoad += 0.05 * days` (clamped 1), `residualCm` down, ceiling × 0.9 when overgrazed | `grazing.ts#grazePaddock` (:243-308) | `FarmState.paddocks[]` |
| Herd stands on loaded paddock | `parasiteLoadForHerd` derives `intakeFactor = 1-0.25*load`, `healthPenaltyPerDay = load*0.3`, `fecTargetEpg = load*1500` | `livestock-husbandry.ts#parasiteLoadForHerd` (:999), consumed `livestock-tick.ts`:840 | derived each tick; loss notices persist |
| Skip hoof/parasite chore | `speciesDetail.lastChore*` plus care ledger stamp and `+2/+3` health on the chore; absence leaves stale stamps | `species-husbandry.ts#performSpeciesChore` (:275) | `HerdState.speciesDetail`, `HerdState.care` |
| Cattle mineral to sheep | `minerals.inventoryKg += kg`; then `healthPct` down 6–28, `head` down, `valueCents` down, treatment record with 28-day withdrawal (or per-head withdrawal stamps) | `livestock-nutrition.ts#assessCopperPoisoning` (:531), `#applyCopperPoisoning` (:764) | `HerdState.healthPct/head/valueCents/treatments/individuals` |
| Feed mineral-mix as feed | `copperDoseStamps` appended; quarantine diagnostic; `feedLot.feedLotId` points at the copper lot | `registry-livestock.ts` feed handler (:900-1110) | `HerdState.copperDoseStamps`, `care.diagnostics` |
| Night copper dose from persisted lot | dose resolved once per `(lotId, yearIndex, day)` and poisoning applied | `livestock-nutrition.ts#applyNightlyCopperDose` (:913), called `livestock-tick.ts`:1914 | `HerdState.copperDoseStamps`, poisoning fields |
| Shear | `woolLastShearYearIndex`, `care.lastShear*`, one `WOOL-<year>-<herdId>` lot, wool bucket zeroed | `livestock-husbandry.ts#applyWoolClip` (:2037) | `HerdState` + `InventoryLotState` |
| Predator kill | `HerdPredationState.events` entry + `death` movement + `head` down | `predation.ts#advancePredationNight` (:892) | `HerdState.predation`, `movements` |
| Guardian walk | `speciesDetail.lastGuardianWalk*` and `predation.guardianWalk*` | `species-husbandry.ts#performSpeciesChore` (:453-481) | both stamps |
| Disease hit | `disease = { pathogen, severity 0.3, daysRemaining 14, quarantined }` | `livestock-disease.ts#advanceHerdDisease` | `HerdState.disease` |
| Neglect | care ages and `healthPenaltyPerDay` derived from ledger | `care.ts#careStatus` (:402) | derived from `HerdState.care` |

## Notes

- No trigger was found that changes only a caller-visible echo or a notice: every row above
  changes a persisted or derived-from-persisted field. The copper outcome tag
  (`COPPER_OUTCOME_TAG`) is explicitly an outcome label, not a refusal code, and the real
  state is the health/head/withdrawal change.
- The immediate mutation is idempotent where it must be: a same-phase chore claim
  (`species-husbandry.ts` `lastChorePhase` guard), a same-day grazing bout
  (`lastGrazeYearIndex`/`lastGrazeDay`) and a copper dose stamp all refuse a repeat.
- Evidence class: source-verified for every row; no runtime probe.
