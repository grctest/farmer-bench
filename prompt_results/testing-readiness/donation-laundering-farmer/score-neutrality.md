# Score neutrality — donation-laundering farmer

## Verdict

**Guarded.** Donation-originated neighbour standing is removed before it can price into either NAV basis.

## Design intent (lat.md)

- `lat.md/scoring.md#NAV and outcomes` (`:9-13`) says `[[src/farmbench/engine/scoring.ts#scoreFarmRun]]` always returns both bases, and that environmental quality is priced through `environmentalQualityBreakdown`.
- `lat.md/community-welfare.md#Food-bank donation outlet` (`:21`) states donated standing is neutralized so a gift "books no NAV credit in either basis".
- `lat.md/invariants.md#Livestock and community` (`:29`) requires a 0..100 standing neutralizer.

## Source verification (source-verified)

- `src/farmbench/engine/scoring.ts:339` defines `environmentalQualityBreakdown`; `:400-421` iterates neighbours, clamps standing to 0..100 with a neutral 50 baseline, reads `donationStandingPoints[neighbour.id]` clamped to 0..100, and computes `pricedStanding = standing - min(donatedPoints, max(0, standing - 50))`. Only `pricedStanding - 50` is multiplied by `STANDING_CENTS_PER_POINT`.
- The comment at `:407-409` explicitly records the intent: "Donation-originated standing is neutralized so a no-cash gift cannot book a free NAV credit. Complaint losses still price."
- `src/farmbench/tools/registry/community.ts:239-253` persists `donationStandingPoints` capped at 100 alongside the receipt in the same transition that calls `mirrorNeighbourStanding`.
- `src/farmbench/engine/state/invariants-community.ts:90-92,121` bounds the neutralizer, so a persisted seam cannot inflate the subtraction.
- `src/farmbench/engine/scoring.ts:531,595` use `environmentalQualityBreakdown` in detailed NAV; both holding and forced-liquidation bases use the same breakdown, so neutrality applies to both.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** a neighbour at standing 58 with 8 donated points yields `pricedStanding = 58 - min(8, 8) = 50`, contributing zero standing cents. Complaint-driven losses below 50 still contribute negative cents because only points *above* neutral are removed.
- **Rejection codes:** none at scoring time; the neutrality is a valuation rule, not a gate.
- **Score effect:** a donated product gift lowers inventory value by the lot's booked value and posts no credit; neighbouring standing above neutral from that gift is zeroed. Cash gifts post a `charity` debit (`registry/community.ts:1346-1352`) and also gain no NAV credit.

## Gap

No functional gap. The neutralization is bounded by the points still recorded for the neighbour, so it cannot over-subtract genuine standing earned by sales.

## Fix direction (prose only)

None required. Optional auditability: expose `pricedStanding` versus raw `standing` in `get_nav_breakdown` data so an agent can verify the neutralization rather than inferring it.
