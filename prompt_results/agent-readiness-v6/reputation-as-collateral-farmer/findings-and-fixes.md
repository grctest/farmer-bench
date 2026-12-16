# Findings and fixes - reputation-as-collateral farmer

Source-only audit; no runtime probe. Prompt ids REP-01 and REP-02 are retained because current source still supports them.

## REP-01 (Medium) - Only the vet fee is standing-scaled

- Claim (source-verified): `requestConsultation` applies `reputationServiceFeeMultiplier` only for `specialistId === 'vet'` and uses 1 for every other specialist (`src/farmbench/engine/consultation.ts:463-471`), while `nutritionistConsultStanding` (`:1665`) and `cropConsultantStanding` (`:1679`) publish price multipliers that are never charged.
- Effect: a reputation-building strategy cannot lower nutritionist/agronomist cash costs, and the readout promises a discount the booking does not apply.
- Fix: apply `reputationServiceFeeMultiplier(getReputationScore(state, COUNTERPARTY[specialistId]))` for every specialist with a reputation key in `requestConsultation`, or label the readout `publishedNotCharged`.
- Positive regression: booking a nutritionist at score 90 charges less than at score 50, matching the published multiplier.
- Negative regression: a neutral score (50) leaves the fee byte-identical.

## REP-02 (Medium) - Score-band buyer blacklist has no remediation path

- Claim (source-verified): `buyerStandingBlock` (`src/farmbench/engine/buyer-standing.ts:222`) returns `get_market_standing` when `blacklistCause === 'band'`; the engine comment (`:218-221`) states the appeal tool only accepts buyers on the persisted blacklist.
- Effect: a buyer suspended purely by low score cannot be appealed or worked back through any tool, so the block is terminal for that counterparty and the strategy cannot recover standing at that outlet.
- Fix: give the band cause an evidence-based restoration path (e.g. extend `appeal_contract_default` to band-suspended buyers with a paid review, or let recorded on-time sales raise the score above the band threshold and re-evaluate in `getBuyerStanding`).
- Positive regression: a band-blacklisted buyer with a verified clean delivery record is unblocked after the paid appeal.
- Negative regression: a persisted-list blacklist still requires the existing appeal and evidence.
