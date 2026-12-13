# Findings and fixes - layer-photoperiod egg-output farmer

Ranked by severity. All findings are `source-verified`; no runtime probe was run. Summary:
Critical 0, High 0, Medium 3, Low 4.

---

## LPE-01 - Light programme is free

- **Severity:** Medium
- **Evidence:** `src/farmbench/engine/poultry.ts#setLayerLightProgram` returns
  `costCents: 0` (line 575) and posts no ledger entry; `_clock` is unused. The tool
  (`src/farmbench/tools/registry/poultry.ts`, lines 200-226) just persists hours.
- **Why it matters:** there is no economic tradeoff in the light decision; 14-18 h is
  always optimal, so the lens's "maintained vs short-day" profit question has a trivial
  answer and no cost side.
- **Exact fix:** charge a nightly electricity cost scaled by hours and bird count (post
  `utilities`/`cash` in the Night pass, or return a cost from the light action), and publish
  it in the action result.
- **Positive regression:** 18 h costs strictly more per night than 12 h.
- **Negative regression:** a flock with no light programme stays at the 12 h default and
  pays nothing.

---

## LPE-02 - `manage_poultry status` publishes an age-blind lay multiplier

- **Severity:** Medium
- **Evidence:** `src/farmbench/tools/registry/poultry.ts` line 265 calls
  `layerLayMultiplier(batch)` without a clock; `layerAgeFactor` returns 1 when the clock is
  absent (`src/farmbench/engine/poultry.ts`, lines 662-672). Herd status passes the clock
  (`src/farmbench/engine/observe-alerts.ts`, line 3678) and can show a different value.
- **Why it matters:** the status readout overstates young pullet and old flock production, so the agent cannot trust it for molt/sell decisions.
- **Exact fix:** pass `state.clock` at line 265 (and include `ageFactor` in the data).
- **Positive regression:** status equals herd-status `eggLay.layMultiplier` for the same flock.
- **Negative regression:** mature flocks in mid-cycle are unchanged (age factor 1).

---

## LPE-03 - Flock observation reports one batch as the whole flock

- **Severity:** Medium
- **Evidence:** `src/farmbench/engine/poultry.ts#poultryFlockObservation` (lines 1009-1012) picks the first laying batch (else the first rearing batch) and reports its `photoperiodHours` and molt state; production is bird-weighted over all laying batches (`layerProductionFactor`, lines 692-712).
- **Why it matters:** with multiple cohorts the light hours, days-to-molt and molt recovery shown can belong to a minor batch while most birds are in another, so the enabling action can be wrong.
- **Exact fix:** aggregate over all active batches: bird-weighted light hours, earliest molt recovery remaining, and the batch-weighted multiplier; publish per-batch rows too.
- **Positive regression:** two batches at 10 h and 16 h with 100 birds each report 13 h-weighted state and the combined multiplier.
- **Negative regression:** a single-batch flock is unchanged.

---

## LPE-04 - Natural day length is not wired into the layer photoperiod

- **Severity:** Low
- **Evidence:** `layerLayMultiplier` uses only `batch.photoperiodHours ?? 12`
  (`src/farmbench/engine/poultry.ts`, line 647); `dayLengthHours` exists in
  `src/farmbench/engine/chill-photoperiod.ts` (lines 31-46) but no poultry caller uses it.
- **Why it matters:** without a light programme, a flock gets a constant 12 h in every season instead of the seasonal day length the crops doc models.
- **Exact fix:** default the photoperiod to the housing's natural day length (clamped 8-18) when no programme is set, and expose the resolved value.
- **Positive regression:** a summer default is longer than a winter default.
- **Negative regression:** an explicit programme still wins.

---

## LPE-05 - Egg settlement authority is split; molt lives outside the multiplier

- **Severity:** Low
- **Evidence:** `advanceLayerProgramNight` (`src/farmbench/engine/poultry.ts`, lines 814-898) posts no eggs; accrual is in the livestock tick (`livestock-tick-helpers.ts`, lines 542-550) and minting in `collect_eggs` (`species-husbandry.ts`, lines 346-435). Molt suppression is a hard-coded 0.15 in `layerProductionFactor` (line 707), not in `layerLayMultiplier`.
- **Why it matters:** the prompt's expected Night-write symbol is not the authority, and any caller of the exported multiplier misses molt.
- **Exact fix:** move the molt factor into `layerLayMultiplier` (or a shared `flockLayMultiplier`) and document the collect chore as the single egg-lot authority; keep the once-per-day guard.
- **Positive regression:** `layerLayMultiplier` on a molting batch is 0.15 x the light/age/shell product... bounded at or below the non-molting value.
- **Negative regression:** non-molting batches are unchanged.

---

## LPE-06 - Shell quality ignores feed and health

- **Severity:** Low
- **Evidence:** `shellQualityPct` is written only at registration (100), placement (96), molt (-6) and recovery (+4) (`src/farmbench/engine/poultry.ts`, lines 200, 273, 502, 624, 856). `eggChoreGrade` (`species-husbandry.ts`, lines 85-113) consumes it but nothing derives it from feed quality or herd health.
- **Why it matters:** the lens expects shell quality from feed and health; today a malnourished or sick flock lays the same shells as a healthy one.
- **Exact fix:** adjust shell quality nightly from feed sufficiency, calcium/mineral status and health (e.g. `shellQualityPct += clamp((healthPct - 70) * 0.05 + (feedSufficiency - 1) * 5, -4, 2)`), bounded 60-100.
- **Positive regression:** a deficient flock's shell quality falls and its egg grade steps down.
- **Negative regression:** a fully fed, healthy flock stays at its current value.

---

## LPE-07 - No paired maintained-vs-short-day lens

- **Severity:** Low
- **Evidence:** no runner lens fixes the light programme per arm or reports a revenue delta.
- **Why it matters:** the profit stage cannot be measured out of the box.
- **Exact fix:** add a two-arm layer lens on one seed (12 h vs 14 h, with and without molt) and publish egg dozens, grade mix, revenue and NAV delta.
- **Positive regression:** the 14 h arm reports more egg dozens and revenue.
- **Negative regression:** default runs are bit-identical.
