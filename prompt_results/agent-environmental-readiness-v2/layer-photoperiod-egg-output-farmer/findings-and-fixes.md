# Findings and fixes — layer photoperiod egg output (re-run)

**Verdict: READY-WITH-GAPS.** The suspected dead/advisory seam is resolved: `layerLayMultiplier` is applied to the nightly egg accrual, molt suppresses output at the productive setting, the light tool persists a bounded 8–18 h value, and the programme advances nightly. Remaining defects are a free lighting lever, a molt factor that replaces instead of multiplies light, a divergent status readout, and no paired counterfactual.

Severity order: **4 Medium, 3 Low.** No High/Critical finding: the loop is functional and monetisable on seed 1 from a fresh layer flock.

---

## F1 [Medium] Lighting is free — no energy or welfare trade-off

- **Where:** `src/farmbench/engine/poultry.ts#setLayerLightProgram` (`:531–579`), exposed by `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` `light` case (`:200–226`).
- **Evidence:** `costCents: 0` at `:575`, no `postLedgerEntry`, `_clock` unused at `:535`. `LAY_LIGHT_HOURS_MIN/MAX` (`:40–41`) bound the value but nothing prices it. `layerLayMultiplier` saturates at 14 h (`:648–651`), so 18 h is a free no-op.
- **Why it matters:** the dominant strategy is one call to 14 h and never revisit; the persona cannot discover an optimum, and the 14 h-vs-short-day profit comparison is almost pure revenue.
- **Fix:** post a once-per-herd-day metered electricity cost when the Night pass runs (new constant `LIGHT_CENTS_PER_HOUR_PER_HEAD`, called from `src/farmbench/engine/labor-system.ts#runNightDomainPasses` beside `advanceLayerProgramNight` at `:538`); publish `lightCostCentsPerDay` on `eggLay`/`flock`; add a bounded shell/welfare debit above ~16 h; make a missing `hours` fail instead of defaulting to 12 in the tool handler (`poultry.ts` tool `:202`).

## F2 [Medium] Molt replaces, rather than multiplies, the light factor

- **Where:** `src/farmbench/engine/poultry.ts#layerProductionFactor` (`:710–718`), specifically `:714`.
- **Evidence:** `(batch.moltDay !== undefined ? 0.15 : layerLayMultiplier(batch, clock))`. At 8–10 h light the unmolted multiplier is 0, but a molting batch is 0.15 — molt *increases* output at short days and discards shell/age. Recovery restores +4 shell points in `advanceLayerProgramNight:857–865`; the factor itself is a flat 45-day step.
- **Why it matters:** directly violates the lens "molt suppressing it further" and gives a wrong-signed molt counterfactual at short day lengths.
- **Fix:** publish `MOLT_PRODUCTION_FACTOR = 0.15` and compute `layerLayMultiplier(batch, clock) * MOLT_PRODUCTION_FACTOR`; keep the `phase !== 'laying' → 0` gate inside `layerLayMultiplier`. Replace the flat factor with a recover-by-day curve shared with `advanceLayerProgramNight`, and expose `moltFactor` in `observe-alerts.ts#eggLay` (`:4245`).

## F3 [Medium] Status and observation disagree on the lay multiplier (clock/age factor)

- **Where:** `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` `status` case (`:265`); `src/farmbench/engine/poultry.ts#layerAgeFactor` (`:673–679`); `src/farmbench/engine/observe-alerts.ts` (`:4242`); `src/farmbench/engine/poultry.ts#poultryFlockObservation` (`:1003`).
- **Evidence:** status calls `layerLayMultiplier(batch)` with **no clock**, so `layerAgeFactor` returns `1`; `get_observation` calls `layerProductionFactor(herd, clock)` with the real clock, so `eggLay.layMultiplier` includes age. Same flock, two different advertised rates. Neither readout breaks out `lightFactor`, `shellFactor`, `ageFactor`; `poultryFlockObservation` carries no multiplier at all. `get_herd_status` (`foundation.ts#herdStatus:304`) carries neither `eggLay` nor `flock`, only `poultryNextActions` (`:1335`).
- **Why it matters:** an agent that trusts `manage_poultry action=status` overestimates eggs from an ageing flock and mis-times feed/collection decisions.
- **Fix:** pass `state.clock` into `layerLayMultiplier` in the status handler; add `layMultiplier` and the three subfactors plus `moltFactor` to `poultryFlockObservation` and merge them in `observe-alerts.ts:4253–4259`; optionally mirror `eggLay`/`flock` into `foundation.ts#herdStatus` so both readouts agree.

## F4 [Medium] No paired lighting/molt counterfactual lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` (crop day-length lens `:832`, only egg lens `'19-egg-shell-quality-farmer'` `:1235–1244`); `docs/reference/scripted-year-baseline.json` (egg-shell lens line 1070).
- **Evidence:** no `layer_*_light`/molt lens in the registry or committed 120-lens artifact. `lat.md/scoring.md#NAV and counterfactual evidence` documents paired careful-vs-control deltas, but not for this lens.
- **Why it matters:** no published, seed-fixed NAV/cash delta demonstrates that maintained lighting beats short days, or prices molt.
- **Fix:** add `layer_long_day`/`layer_short_day` and `layer_molted`/`layer_not_molted` spec pairs with metric `nav` (or `cash`), an opening-state transform that sets `photoperiodHours`/`moltDay` on the seeded laying batch while holding placement and clock fixed, then regenerate the reference artifact. Fix F2 first so the molt pair has the right sign. Runtime was not re-probed here (operator instruction), so this remains a static finding.

## F5 [Low] `advanceLayerProgramNight` is not the lot writer

- **Where:** `src/farmbench/engine/poultry.ts#advanceLayerProgramNight` (`:818–902`); call site `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (`:538`).
- **Evidence:** the function only flips `rearing → laying`, clears a completed 45-day molt, and advances broiler `daysSinceBirth`; it posts no inventory or ledger. The multiplier-bearing accrual is `src/farmbench/engine/livestock-tick.ts` (`:1589–1612`) via `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead` (`:566–575`); the lot is written by `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` `collect` (`:1985–2032`), `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` `collect_eggs` (`:351–449`), or `src/farmbench/engine/automation-effects.ts#autoEggCollection` (`:219–348`). All three draw from accrued `productUnits` and use once-per-day lot ids, so no double-mint.
- **Why it matters:** the stage-4 question as posed has a false premise; an agent that never calls a collect tool has eggs accrued but no saleable lot. This is a discoverability/documentation seam, not a broken loop.
- **Fix:** either move a once-per-night lot writer into `advanceLayerProgramNight` (keeping the existing day-keyed ids and making the collect actions book against it), or correct the prompt/`lat.md/livestock.md#Poultry lifecycle and hatchery` to state the accrual-then-collect chain and point agents at `eggLay.enablingTool` / `poultryNextActions`.

## F6 [Low] Shell quality is not driven by feed or health

- **Where:** `src/farmbench/engine/poultry.ts#shellQualityPct` writes at `:200` (registration 100), `:502` (placement 96), `:624` (molt −6), `:860` (recovery +4); read by `src/farmbench/engine/species-husbandry.ts#eggChoreGrade` (`:92`) and `src/farmbench/tools/livestock/registry-livestock.ts#eggLotGrade` (`:1157`).
- **Evidence:** a `src/`-wide search finds no other writer. Feed/water/health/heat change `yieldMultiplier` through `src/farmbench/engine/livestock-tick.ts#tick`'s `herdDiscipline` (`:855–919`), which scales *quantity*, not the shell grade. So the stage-4 phrase "shell quality from feed and health" is only half-wired.
- **Fix:** persist a ration/health/heat-driven shell-quality delta on the batch in the Night tick (extend `advanceLayerProgramNight` with a `shellQualityPct` patch bounded to `[60,100]`), then let the existing collection/sale grade chain consume it.

## F7 [Low] Egg-lot book value is grade-blind until sale

- **Where:** `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (`:429`) and `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` collect (`:1992`): `valueCents = dozens * EGG_CENTS_PER_DOZEN`; `src/farmbench/engine/scoring.ts#collectRawSums` (`:771–775`) and `#computeNav` (`:1032`).
- **Evidence:** `EGG_CENTS_PER_DOZEN = 320` (`src/farmbench/engine/automation-effects.ts:78`, catalog `catalog/data/products/livestock.json:6–12`) is stamped regardless of the lot's `grade`; grade reaches cash at sale via `settledLotPriceCents` + `eggShellQualityMultiplier` (`registry-livestock-sales.ts:260–307`, `:651–683`), but NAV holds the lot at par (0.85 haircut only on the forced basis, `scoring.ts:1055`). A `B`/`C`/aged lot is therefore overstated in holding NAV until sold.
- **Why it matters:** low severity because `lat.md/enterprise-economics.md#Chains and sale paths` explicitly treats booked value as a cost basis; still, a layer-only agent's NAV does not reflect its shell-quality decisions before liquidation.
- **Fix:** stamp `valueCents` with the collection grade multiplier (`A/free-range A` 1, `B` 0.9+shell, `C` 0.72) or add a signed NAV write-down for graded egg lots, mirroring the residue-bucket pattern in `scoring.ts#environmentalQualityBreakdown`.

---

## Verified working (source-verified)

- Light tool writes a bounded, persisted 8–18 h `photoperiodHours` and is invariant-checked (`poultry.ts#setLayerLightProgram`, `invariants-livestock.ts:489–490`).
- `layerLayMultiplier` derives output from light × shell × age and returns 0 when not laying; it is consumed by `layerProductionFactor` → `productUnitsPerHead` → the nightly accrual (not advisory).
- `get_observation` exposes clocked `eggLay.layMultiplier`, `photoperiodHours`, molt countdown and the collect hint; `poultryNextActions` reaches every foundation read.
- Molt is a priced 2,500¢ reset with a persisted 45-day recovery; output is suppressed at the productive 14 h setting.
- Egg lots are written once per herd/day from accrued units (never minted by a collect chore), carry state-derived grade and contamination, and settle to cash and NAV.
- Floor-egg degradation, cold-chain decay and contaminated-egg disposal are live.
- **Runtime behaviour was not re-probed** (fixed-seed dispatcher probe skipped per operator instruction); all of the above comes from current source and committed catalog/reference files.

## Resolved since prior audit

The prior report in this folder (treated as a historical lead only) made claims that current source no longer supports; current source wins:

1. **Prior "lay multiplier reaches the egg lot" / suspected dead seam — confirmed resolved, with corrected path.** It reaches the *accrual* through `layerProductionFactor` → `productUnitsPerHead` → `livestock-tick`, not through `advanceLayerProgramNight` as the prior stage-4 text asserted (F5 above).
2. **Prior "molt zeroes output via `phase !== 'laying'`" — no longer true.** A molting batch stays `phase: 'laying'`; `layerProductionFactor:714` applies a flat 0.15 factor. Suppression is real at 14 h but is a replacement, not a zero and not a further multiplier (F2 above).
3. **Prior "status omits the lay multiplier" — partially resolved.** `manage_poultry status` now publishes `layMultiplier` (`:265`) and `get_observation` publishes a clocked `eggLay.layMultiplier`, but the status value is computed without a clock and therefore omits the age factor (F3 above). Molt countdowns are also now published by `poultryFlockObservation`.
4. **Prior "egg lot price is flat with no grade ladder" — partially resolved.** The lot's *book* value is still flat (F7), but sale cash is grade-, shell- and housing-adjusted through `settledLotPriceCents` and `eggShellQualityMultiplier`.
5. **Unchanged from the prior audit:** lighting is still free (F1) and no paired lighting/molt lens exists (F4).
