# Predation coupling — pit-overflow and carcass farmer

## Verdict

**Guarded.** Uncollected carcasses are an explicit term in the disease-introduction multiplier and feed predation attractance; they do not vanish.

## Design intent (lat.md)

`lat.md/livestock-systems.md#Predation and barn hygiene` says `[[src/farmbench/engine/predation.ts#predationIntroductionMultiplier]]` feeds a single multiplier into `advanceHerdDisease`, with uncollected carcasses adding attractance and `DISPOSAL_METHODS` scaling exposure. `lat.md/invariants.md#Livestock and community` requires the persisted seam to validate.

## Current-source verification

- **source-verified** `predation.ts:718-737` — without a `herd.predation` seam the function returns `1` (neutral); otherwise it returns `(1 + max(0,90−bedding)/300 + pests×0.01 + uncollected×0.02) × DISPOSAL_METHODS[disposalMethod].diseaseFactor`, rounded to 3 decimals. `uncollectedCarcassCount(herd)` is the carcass term.
- **source-verified** `livestock-tick.ts:110,906` passes `introductionMultiplier: predationIntroductionMultiplier(herd)` into `advanceHerdDisease` on the live tick — the coupling is wired, not dead code.
- **source-verified** `predation.ts:595-715` records kills as `death` movements that the compounding clock can see and caps retained events at `MAX_PREDATION_EVENTS`.

## Observed state changes / rejection codes / score effects

- **source-verified:** low bedding, pests and uncollected carcasses yield a multiplier >1 (e.g. bedding 50 / pests 3 / one carcass / `bury` → 1.183); the arithmetic is quoted from source, not probed here.
- **source-verified:** the multiplier raises the infection draw; a hit stamps disease severity, duration and quarantine, which can gate sales and move NAV through health/head loss.
- **Rejection codes:** none on the coupling path; `manage_predation` gates lethal control on a permit elsewhere. **Score effect:** indirect through herd health, not a direct posting.

## Gap

No functional gap. The multiplier is active only when the optional `predation` seam is registered; a run that never opts in keeps the legacy disease path — that is documented opt-in design, not a bypass.

## Fix direction (prose only)

None required. Optional readability: publish the derived multiplier and its components in the predation status readout so an agent can see why infection hazard rose.

**Evidence: source-verified.**
