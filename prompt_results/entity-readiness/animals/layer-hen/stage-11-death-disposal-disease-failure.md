# Stage 11 — Death, disposal and disease failure

Verdict: partial. Evidence: source-verified.

Normal mortality 0.0002/day settles integer head loss through `livestock-tick-helpers.ts#settleMortality` (the only writer that reduces head for death, per `lat.md/livestock.md:15,19`); removed birds leave saleable inventory and are recorded as death movements (`predation.ts#advancePredationNight:628` similarly records kills). `assertStateInvariants` (`engine/state/invariants.ts`) and livestock invariants reject a dead/depopulated bird still counted or sold twice, with specific codes.

Predation (`predationRisk:364`) and ordinary disease (`advanceHerdDisease:151`) are live. HPAI catastrophe is operator-ordered only (L-F1): `orderStandstill` + `depopulateFollowup` remove the whole herd, apply the 6.2-mile control zone through `insideControlZone`, and pay the 0.5-rate indemnity once; a control-zone bird cannot be sold. The T7 avian-ban `unreported` move is priced, not free (`lat.md/livestock-systems.md:63`).
