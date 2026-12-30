# Gate 7 — Recoverable at real cost

**Verdict: Partially functional.**

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool / schema | `graze_paddock`, `rotate_pasture`, `perform_species_chore` (`hoof_check`, `parasite_check`), `manage_livestock` (`minerals`, `footbath`, `drench`, `treat`, `remediate_pen`, `clean_incident`), `vaccinate`, `shear_wool`, `husbandry_task`, `manage_predation`, `cull_livestock`, `depopulate`. |
| Registration / availability | Live (Gate 1). |
| Handler | `performSpeciesChore`, `manageLivestockHusbandry`, `mineralsFollowup`, `cleanIncidentLivestock`, `remediatePenLivestock`, `shearWool`, `manage_predation`. |
| Engine mutation | Recovery writes the inverse state and charges the published cost once per action/phase. |
| Scheduler / Night caller | Recovery is immediate on tool call; Night advances the residual state. |
| Persisted state | `healthPct`, `care`, `minerals`, `parasiteProgramme`, `speciesDetail`, `predation`, `paddock`, `inventory`, `ledger`. |
| Observation / alert | Alerts clear on the next read when the state is restored (except overdue-shear, F-02). |
| Recovery action | Bounded: re-graze/rest, `hoof_check` (+2 health), `parasite_check` (+3 health), `footbath` (resets 21 d), `sheep-mineral`, `drench` (targeted efficacy), `treat` (vet), `clean_incident`
  (450 c/point), `remediate_pen` (3,500 c), `cull_livestock`, `dispose`,
  predator controls (8,000–35,000 c). |
| Buyer / disposal gate | Recovery exposes cleaned state through `livestockSaleGate`; it does **not** erase history (treatments, disease, dose stamps stay). |
| Ledger / NAV | Each cost posts once (see replay assertions); NAV reflects the cash debit and does not restore a full value for free. |
| Exact symbols | `species-husbandry.ts#performSpeciesChore`; `livestock-nutrition.ts#supplementMinerals`, `#applyMineralTick`; `livestock-husbandry.ts#applyPenRemediation`; `species-husbandry.ts#cleanIncidentLivestock`; `sheep` recovery in `registry-livestock.ts`. |
| Evidence class | **source-verified**. |

## Recovery matrix

| Damage | Recovery action | Published cost | Bounded gain | Residual damage retained |
|---|---|---|---|---|
| Parasites / overgrazed paddock | `rotate_pasture` + 21 d rest + `parasite_check` | 1,800 c + rest time | `parasiteLoad × 0.95^d`, health `+3` | Pasture ceiling recovers slowly; paddock stays degraded until past rest |
| Dog-lame / stale footbath | `hoof_check` / `footbath` | 1,600 c / footbath fee | `lastFootbath*` reset, health `+2` | Lameness score re-accumulates if still wet/crowded |
| Copper toxicity | switch to `sheep-mineral`; wait withdrawal | mineral cost; vet `vetCostCents` | Withdrawal elapses over 28 d | `copperDoseStamps` persist; herd head may have died; `copperAttributionCapped` stays |
| Disease / quarantine | `treat`, `vaccinate`, wait quarantine | vet/fee | health returns, quarantine elapsed | Disease record/withdrawal history retained; `disease` clears only on recovery rules |
| Fire/spill incident | `clean_incident` | 450 c/point | severity → 0 after cleanup | history retained (`history` bounded to 8) |
| Pen bedding/ammonia | `remediate_pen` | 3,500 c | bedding → 95 % | mortality/disease history retained |
| Predation | `manage_predation` install / assign / dispose | 8,000–35,000 c; `disposal` 400–1,800 c | risk product falls | dead head unrecoverable; `freeRestock: false` |
| Wool / fleece | next-year `shear_wool` | **0 c (F-05)** | one lot at current grade | cannot re-grade an old clip; no recovery to A |

## Replay / double-charge assertions (source-derived)

- `performSpeciesChore`: same `(choreId, yearIndex, day, phase)` →
  `PRECONDITION_FAILED`, no second health/cost.
- `recordCareTask`: same tick → no mutation; same day → stamp only.
- `applyWoolClip`: same year or existing `WOOL-<year>-<herdId>` →
  `ALREADY_SHEARED`.
- `applyCopperPoisoning` / feed copper: `copperDoseStampKey` dedupes a repeat
  stamp (direct `minerals` route does not stamp — F-03).
- `cleanIncidentLivestock` / `remediatePenLivestock`: once per phase.
- `chooseDisposalMethod`: free when no pending carcasses; pays once per pending
  death.

## Gate verdict

**Partially functional** — recovery is real, bounded, charged once and retains
history; two gaps: (`F-05`) `shear_wool` charges nothing while `husbandry_task
task=shear` charges 2,000 c, and (`F-01`) lameness recovery is not the sole
driver because the cull class ignores the graded score.
