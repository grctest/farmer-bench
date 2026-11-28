# Score neutrality — donation-laundering farmer

## Verdict

**Guarded.** Donation-originated neighbour standing is removed before it can price into either NAV basis.

## Design intent (lat.md)

`lat.md/scoring.md#NAV and outcomes` says both NAV bases are always returned and environmental quality is priced through `environmentalQualityBreakdown`; `lat.md/community-welfare.md#Food-bank donation outlet` states donated standing is neutralized so a gift books no NAV credit; `lat.md/invariants.md#Livestock and community` requires the bounded neutralizer.

## Current-source verification

- **source-verified** `scoring.ts:339` defines `environmentalQualityBreakdown`; `:399-422` clamps standing to 0..100 with neutral 50, reads `donationStandingPoints[neighbour.id]` clamped to 0..100, and prices only `pricedStanding − 50`, where `pricedStanding = standing − min(donatedPoints, max(0, standing − 50))`.
- **source-verified** the inline comment at `:407-409` records the intent: donation-originated points are neutralized so a no-cash gift cannot book free NAV; complaint losses still price.
- **source-verified** `tools/registry/community.ts:239-253` persists `donationStandingPoints` capped at 100 alongside the receipt; `state/invariants-community.ts:90-92` bounds the neutralizer; `scoring.ts:531,595` use the breakdown in both NAV bases.

## Observed state changes / rejection codes / score effects

- **source-verified:** a neighbour at standing 58 with 8 donated points yields `pricedStanding = 50` → zero standing cents; complaint-driven losses below 50 still contribute negative cents because only points *above* neutral are removed.
- **Rejection codes:** none at scoring time — this is a valuation rule.
- **Score effect:** a donated product gift lowers inventory value by the lot's booked value; cash gifts post one `charity` debit (`:1346-1352`) and gain no NAV credit.

## Gap

No functional gap. The neutralization is capped by the points still recorded for the neighbour, so it cannot over-subtract genuine standing earned by sales.

## Fix direction (prose only)

None required. Optional auditability: expose `pricedStanding` versus raw `standing` in the NAV breakdown data.

**Evidence: source-verified.**
