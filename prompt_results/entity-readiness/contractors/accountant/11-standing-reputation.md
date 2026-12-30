# 11 — Standing and reputation

## Scope

Verify whether using the accountant moves any buyer/lender standing or
reputation band, whether a no-conflict specialist is standing-neutral, and
whether any claimed reputation effect has a live caller.

## Evidence matrix

| Effect | Source | Outcome | Check | Evidence |
|---|---|---|---|---|
| Consultant reputation counterparty | `COUNTERPARTY` has no `accountant` key | no score exists to move | pass | source-verified |
| Booking adjustment | `requestConsultation` calls `adjustReputation` only for vet/agronomist/nutritionist | accountant booking leaves reputation untouched | pass | source-verified |
| Reply settlement adjustment | `advanceConsultationNight` calls `adjustReputation` only for vet/agronomist/nutritionist | accountant stays neutral | pass | source-verified |
| Cancel reversal | `cancelConsultation` reverses only vet/agronomist/nutritionist | accountant unaffected | pass | source-verified |
| Buyer / elevator standing | accountant path never touches elevator standing | neutral | pass | source-verified |
| Credit rating | accountant path never calls `applyRatingEvent` | neutral | pass | source-verified |
| Lender standing band | `lenderStandingBand` inputs: `openBreaches`, `packageComplete`, `rating` | accountant indirectly enables `packageComplete`, so the band can become STRONG; no reputation score is changed | source-verified |
| Lien standing | no lien write from consultation | neutral | pass | source-verified |

## Detail

The specialist has `conflict: false` and is standing-neutral in the literal
reputation sense: `COUNTERPARTY` has no accountant entry, and the three
`adjustReputation` sites in `consultation.ts` cover only vet, agronomist and
nutritionist. `manage_consultation action=status` likewise publishes standing
only for `vetStanding`, `cropConsultantStanding` and `nutritionistStanding`.
There is no accountant contract-review or lien effect. Engaging the accountant
does not move buyer, elevator, lender or credit standing.

The one indirect, intended effect is through the lender package: a complete
package changes `lenderStandingBand` (e.g. `WATCH` → `STRONG` for an A/B
rating). That is the package gate's band, not a reputation score, and is
driven by `packageComplete`. Note `LENDER_BAND_TERMS` gives STRONG, STABLE and
WATCH the same limit/spread terms; only `RESTRICTED` differs, so the band
label's pragmatic effect is small.

Flagged explicitly: **the accountant is documented as no-conflict and is
standing-neutral; no buyer/lender reputation band is changed by the
consultation itself.**

## Status

**Fully functional** (source-verified; standing-neutral as intended).

## Findings

- None specific to standing; ACC-04 (alert) is the closest observational gap.
