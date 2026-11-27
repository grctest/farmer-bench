# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year reward guarding/hygiene and punish exposure?

**Status:** source-derived prediction; **no runtime probe was executed**, no provider invoked.

**Source-verified profit levers:**
- Reward: `PREDATOR_CONTROLS` buy real efficacy (`predation.ts:79-104,399-405`), guardian dogs reduce risk multiplicatively (`:406-413`), hygiene restores bedding to 95 and lowers disease introduction (`:554-589,718-737`), and confined housing zeroes the fox-raid take (`housing.ts:214`).
- Punish: `advancePredationNight` kills/injures with `death` movements and disposal compounding (`predation.ts:595-714`); uncollected carcasses add up to +0.5 attractance (`:417`); unguarded range herds lose `FOX_RAID_TAKE_SHARE = 0.03`/night during fox_raid (`livestock-tick.ts:697`); poor hygiene raises disease mortality via `predationIntroductionMultiplier`.
- No published predation counterfactual appears in `lat.md/environmental-systems.md#Environmental readiness integration`.

**Verdict:** Consequences are real and priced, but because the observable band is historical (F1), an agent cannot reliably trade guarding cost against forward seasonal risk using only the advertised observation. Fix F1/F2 first, then add a `guarded` vs `exposed` fixed-seed lens.

**Fix:** publish realized `predationLossCents` and `predationEvents` in `get_dairy_status`-style herd readouts so profit attribution is possible.
