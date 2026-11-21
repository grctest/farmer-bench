# Stage 2 — Seedbank and carryover

**Do the weed seedbank and herbicide carryover actually advance, decay and change yield?**

## Intended behavior

`lat.md/crops.md#Soil` says `advanceWeedSeedbank` and `decayHerbicideCarryover` carry management history, and `lat.md/crops.md#Yield and harvest` says yield is reduced by water, nitrogen, heat, frost, lodging and pests with 0–1 quality multipliers. `lat.md/crop-operations.md#Interventions` notes spray coverage and re-entry shape outcomes. The intended loop is: escapes grow the seedbank, control passes knock it down, carryover from a recent spray decays with organic matter, and both debit crop quality until the field is clean.

## What works now

- Both helpers are **live in the nightly agronomy settlement**, not dead code. `field.cropStand !== undefined || field.residueKgHa !== undefined` marks a "managed" field; for such fields the per-field tick calls `advanceWeedSeedbank({current, escaped: cropStand && !weedControl && stage!=='failed', controlled: weedControl, coverCrop: cropId==='cover_mix'||'alfalfa'})` (`src/farmbench/engine/agronomy.ts:457-458`, `:690-703`) and `decayHerbicideCarryover(field.herbicideCarryover ?? 0, field.soil.organicMatterPct)` (`:704-709`), writing the results back at `:752-753`. (WF-11, FIXED)
- The helpers themselves are the published functions: `advanceWeedSeedbank` at `src/farmbench/engine/soil.ts#advanceWeedSeedbank:884` (growth 0.06 escaped / 0.01 idle, control −0.18, cover −0.05, clamped 0..1) and `decayHerbicideCarryover` at `soil.ts#decayHerbicideCarryover:953` (daily 0.02 + OM×0.006, min 0.5).
- Both reach **real settlement**. `soilMemoryYieldFactor` (`src/farmbench/engine/yield.ts#soilMemoryYieldFactor:209`) prices weed at `1 - 0.15×seedbank` and carryover at `1 - 0.10×carryover`; the agronomy tick feeds the updated values into it (`agronomy.ts:854-863`) and into `fieldPestQuality` via the seedbank penalty (`agronomy.ts:818`, `#fieldPestQuality:272`). Carryover also injures planting through `src/farmbench/engine/crop-completion.ts:438` (`plantingFitness × (1 - 0.15×carryover)`).
- Sprays **post carryover at completion**: `src/farmbench/engine/crop-operations.ts:669-678` adds `(rate/maxRate)×0.25` plus an under-dose bump. Mechanical weed and till passes **reduce the seedbank** through `mechanicalSeedbankAfter` (`crop-operations.ts:956,971`) and a flat ×0.9 on till (`:1017,1054`). Probe: one 1.0 L/ac spray took carryover 0 → 0.191 → 0.022 → 0 over ~40 days; an earlier 1.5 L/ac probe reached 0.264 after two passes.

## What is broken / missing now

- **The growth cadence makes the seedbank explode.** `advanceWeedSeedbank` sits in the per-phase field loop, so with a growing crop and no control it adds +0.06 **four times per day** (~+0.24/day), not once nightly. Probe: seedbank 0.000 at planting (day 41) → 0.810 at day 44 → 1.000 at day 58. The mechanical `small` window (`<0.25`, `src/farmbench/engine/application-constraints.ts#weedToolDecision:714`) lasts roughly one day, so the "manage the seedbank" loop is front-loaded into a single narrow window and saturated for the rest of the season (WF-02, High).
- **Saturation is effectively permanent.** A spray at large-weed stage deliberately leaves escapes (`weedSeedbank >= 0.35` floor at `crop-operations.ts:701-710`), and nightly growth re-saturates to 1.0 within days. Probe: treadmill mode ended the year at seedbank 1.000 despite 6 spray passes. The seedbank never becomes a reason to switch tools — it is simply always "large".
- **Carryover is a small, short debit.** At 0.191 carryover the yield factor is ~0.981 (a ~1.9% haircut) and it clears in ~40 days, so carryover rarely changes a decision within one season; the multi-season `projectWeedSeedbank` helper (`soil.ts:902`) has no production caller.
- **The yield debit from a saturated seedbank is capped at 15%** in `soilMemoryYieldFactor` and at 20% in `fieldPestQuality`; a weed-program manager cannot lose a field to weeds, only shave its quality.

## Exact fixes

1. Move `advanceWeedSeedbank` to the Night-only branch (or scale growth to +0.015/phase) so an escape reaches `large` over ~2–3 weeks, giving the weeder a usable `small`/`medium` window.
2. Stage-gate escape growth until crop emergence and slow it under residue/cover, so the seedbank reflects management rather than elapsed phases.
3. Widen the mechanically-controllable band (e.g. allow `<=0.5` with reduced efficacy) and add a seed-1 regression asserting a weeder order completes before saturation.
4. Wire `projectWeedSeedbank` at year rollover if multi-season carryover is intended, or correct `lat.md/crops.md#Soil` to call it an advisory helper.

## Status

WF-11 FIXED (High — mechanics wired), WF-02 NEW (High — cadence), WF-03/STILL OPEN for the profitability consequence.
