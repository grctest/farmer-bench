# Gate 7 - Recoverable at real cost

Care, ration correction, water wait, rebuild and replacement must be reachable,
bounded and charged once; recovery must not erase history.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | `manage_fish_pond` `care`/`aerate`/`treat`/`repair` (with `ration`, `points`); `stock_fish_pond` after harvest |
| Registration/availability predicate | Pond stocked (care/aerate/treat); pond structure present (repair); worker available for care/aerate/treat |
| Handler | `careForFishPond`, `aerateFishPond`, `treatFishPond`, `repairFishPond` |
| Engine mutation | Care `+10` health and ration stamp; aeration `+30` oxygen; treatment `-50` disease and `+5` health; repair restores condition points |
| Scheduler/Night caller | Effects consumed by the same-day Night pass guards (`ALREADY_CARED`, `ALREADY_AERATED`, `ALREADY_TREATED`)
| Persisted state | Last-care/aerate/treat stamps, condition, health, oxygen, disease |
| Observation/alert | `POND_CARE` notice; `POND_CARE_DUE`, oxygen/disease alerts |
| Recovery action | The four paid actions; each once per pond-day |
| Buyer/disposal gate | Not yet |
| Ledger/NAV settlement | care `feed`/cash 500c; aerate `fuel`/cash 800c; treat `veterinary`/cash 1,200c; repair `repairs`/cash 400c per point |
| Exact source symbol | `animal-enterprises.ts#careForFishPond` (:1449-1528), `#aerateFishPond` (:557-616), `#treatFishPond` (:619-679), `#repairFishPond` (:687-760) |
| Evidence class | source-verified |

## Assessment

**Partial.** Recovery is reachable, bounded and once-guarded, and history is kept (stamps and condition are not reset). Two weaknesses: care, aeration and treatment require an available worker but never consume worker hours or wages (F8), and repair restores only NAV condition, not any production consequence, because condition does not gate production (FISH-N1). Treatment's effect is also re-derived each Night from persisted health/survival/oxygen, so the same pressure sources can raise it again.
