# Stage 11 — Death, disposal and disease failure

Verdict: partial. Evidence: source-verified.

Routine mortality 0.0007/day settles integer head loss through `settleMortality` and death movements; `assertStateInvariants` prevents a dead bird being sold or counted twice with specific codes. Predation is live (`predation.ts:364,628`) with disposal-method multipliers feeding disease exposure (`:111-113` of `lat.md/livestock-systems.md`). Disease quarantines through `advanceHerdDisease:151`.

HPAI depopulation is operator-ordered only (B-F2): `orderStandstill`/`depopulateFollowup` remove the batch, apply the 6.2-mile zone and pay once; a control-zone bird cannot be rerouted to a live-sale outlet because the sale gate checks `insideControlZone` and quarantine. No runtime probe confirmed the unassisted/assisted outcome path.
