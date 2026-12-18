# Stage 5 — Profit

**Question:** does a fixed-seed season show a real cost of heavy grazing versus rest plus drench,
with withdrawal respected at sale?

**Runtime note:** the fixed-seed dispatcher probe was **skipped** per operator instruction; no
tests were run. The conclusions below are static file/symbol evidence, not a re-executed season.

## Design intent (docs)

- `lat.md/scoring.md#NAV and counterfactual evidence` — published lenses are careful-vs-control
  paired comparisons; a lens passes only when careful-minus-control NAV/cash is positive.
- `lat.md/livestock-systems.md#Welfare and husbandry` — `drenchEfficacy` bands
  (`0.95` FEC-targeted rotated, `0.45` blind repeat, `0.6` blind with refugia), `FEC_VALID_DAYS=60`.
- `lat.md/livestock-systems.md#Disease and health` / `lat.md/livestock.md#Herds#Herd detail and
  withdrawal chain` — withdrawal gates sale from the longest outstanding treatment course.

## What works (source-verified)

- **Heavy grazing is genuinely costly.** Continuous occupancy pins `restDays: 0`
  (`grazing.ts#408-411`), so no nightly decay; each graze adds `0.05 × days` (`grazing.ts#312-315`).
  Twenty one-day grazes (or three seven-day bouts) push a fresh load to the 1.0 cap. At load 1 the
  tick applies a 25% intake cut to yield and gain, a 0.3/night health penalty, a realized-loss
  write-down and a small mortality share (`livestock-tick.ts#901-984`). Health and head flow into
  NAV via `livestockNavValueCents` (`zone-observability.ts#321-360`).
- **Rotation is a real escape.** `advancePaddocksNight` (`livestock.ts#450-460`) decays each
  vacant paddock nightly toward `PARASITE_LOAD_FLOOR`, and `restHousingPaddock` gives a 7-day rest
  to the vacated paddock on a `rotate_pasture`. A 21-day rest gate (`grazing.ts#68`, `rotationGate`
  474-509) enforces recovery before re-entry. On a fixed seed, an agent can therefore keep loads
  low by cycling paddocks; a continuous-grazing arm cannot — the asymmetry is structural.
- **Drench is a paid, consequential treatment with withdrawal.** `handleParasiteActions#drench`
  (`tools/livestock/registry-livestock-parasites.ts#106-180`) charges 1,500 cents, calls
  `drenchEfficacy` (137-145), records a 48-tick treatment (`recordTreatment`, 155), raises
  `healthPct` by `round(efficacy × 2)` (160-163) and stamps the rotated product. The herd-work
  path (`herd-work.ts#runDrenchDecision`, 476-590) charges crew hours, rolls a resistance
  accumulator, records the published `56`–tick withdrawal and gates on product/species rules.
  `drenchEfficacy` (`livestock-husbandry.ts#938-979`) implements the three published bands,
  making an FEC-targeted rotated drench strictly better than a blind repeat.
- **Withdrawal is respected at sale.** `livestock-health.ts#withdrawalTicksRemaining` (176) and
  `checkLivestockSaleAllowed` (205) gate the authoritative livestock sale gate on the longest
  outstanding course; `get_herd_status` publishes the countdown and blocking treatment
  (`foundation.ts#478-487`). A drench therefore costs cash *and* a sale hold — a real trade-off.

## Broken / missing for an AI agent

- **[Medium] Drench never lowers the *pasture* load.** Neither drench handler writes
  `PaddockState.parasiteLoad` — the parasite tool writes only `healthPct`, `treatments` and
  `parasiteProgramme.drenchPlanId` (registry-livestock-parasites.ts#156-168); `runDrenchDecision`
  writes only treatments and herd-work state (`herd-work.ts#564-573`). The pasture stays
  contaminated and the herd re-ingests the same burden on return, so "rest + drench" gets only
  the animal-side half of its intended benefit.
- **[Medium] FEC draw ignores the paddock load.** `fec_test`
  (`registry-livestock-parasites.ts#35-104`) charges 2,500 cents and draws
  `uniform(seed,'livestock',day,coord,2) × 1500 × (1 − healthPct/200)` (50-66). It never reads
  `parasiteLoadForHerd(...).fecTargetEpg` or the herd's paddock load. The diagnostic cannot
  confirm which paddock is hot, so a "test then target" strategy is partially blind.
- **[Medium] No paired grazing lens.** `lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES`
  (22-28) is `structure_condition | soil_fertility | compaction_stone | standing | honey_grade`;
  `COUNTERFACTUAL_LENSES` (1613) and the V6 persona set contain no grazing/parasite/drench lane
  (the only rotation lane is the crop `v6-rotation-diversity-farmer`, 1739). The committed
  reference artifact therefore has no continuous-vs-rotational NAV delta; profitability on a
  fixed seed is argued from the mechanic, not committed evidence.
- **Single-seed limitation.** Season length/pasture growth are weather-driven
  (`weather.md#Daily weather`, `grazing.ts#isPastureGrowingSeason` days 1–245). One seed proves
  little; a paired lens across the LENS seeds is needed.

## Fix (exact file/symbol)

1. `src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions`
   (`drench`, 106-180) and `src/farmbench/engine/herd-work.ts#runDrenchDecision` (476-590) — after
   a successful drench, reduce the occupied paddock's `parasiteLoad` by
   `efficacy × (1 − refugiaShare)` floored at `PARASITE_LOAD_FLOOR`, and persist it through the
   handler's returned state; keep the refugia floor so resistance is not selected to zero.
2. `src/farmbench/tools/livestock/registry-livestock-parasites.ts#fec_test` (50-66) — seed the
   egg-count draw from `parasiteLoadForHerd(state, herd).fecTargetEpg` with bounded noise and
   keep the health modifier as a secondary factor; publish the target beside the measured EPG.
3. `src/farmbench/runner/lifecycle-drivers-environmental.ts` — add `graze_continuous` /
   `graze_rotational` specs (paired careful/control paddock-load transforms, `metric: 'nav'`) to
   the persona-lens registry, then regenerate `docs/reference/scripted-year-baseline.json` via
   the committed checker so the profit claim has paired evidence.
4. Publish the post-action load delta in the `graze_paddock`/`rotate_pasture` and `drench` result
   data so an agent can close the feedback loop without a read tool (see `01-orientation.md`).

**Status:** heavy-grazing cost and withdrawal-at-sale are live; drench→pasture, FEC→load and
paired evidence are the remaining profit-loop gaps.
