# Stage 7: Channel access

**Auditor question.** Confirm decertification closes premium channels, not merely relabels them.

## Design claim

A suspended or decertified claim must stop paying at every outlet.

## Source-verified evidence

`activeCertifications` filters suspended/inactive applications for both `certificationPremiumPct` and `resolveCertificationSale`; `certificationOutletMatches` restricts `local_csa` to a matching outlet. Because crop, livestock and specialty sale handlers all call the same resolver (stage 5), switching channel cannot revive a suspended premium. `certificationStatus` is clock-derived, so a suspension genuinely lapses on its published date rather than being permanently flagged.

## Runtime / artifact evidence

Source-verified; no channel-switch counterfactual was executed.

## Verdict

**WORKS — fail-closed across outlets by construction.**

## Fix

Add a regression test that a suspended claim pays 0 through `sell_spot`, `sell_product` and `settle_specialty_contract`.

