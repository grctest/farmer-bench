# Stage 3 - Concessions

Question: does `counterQuoteForRound` produce a geometric concession schedule a round actually uses?

## What works

- **source-verified** `counterQuoteForRound` (`src/farmbench/engine/negotiation.ts:330-345`) is
  geometric in form: `opening + (reservation - opening) x progress`, where
  `progress = 1 - product(1 - c_i)` over rounds 2..round (`counterConcessionProgress`, `:313-327`)
  and each `c_i` is the profile's per-round concession with a seeded +/-50% jitter
  (`jitteredCounterConcession`, `:284-311`), clamped to 0..0.95. The remaining gap decays
  multiplicatively, so the approach to the reservation is monotone.
- **source-verified** A live round uses it: `submitNegotiationOffer` asks for the counter at
  `round + 1` and appends it as a counterparty offer (`negotiation.ts:550-586`), and
  `make_negotiation_offer` persists the resulting session (`advanced-systems.ts:565-586`).
- **source-verified** The opening quote is separate (`openingCounterQuoteCents`, `:245-278`), and
  the jitter is keyed by seed/session/day/round, so the schedule is replayable.

## What is broken or missing for an agent

- **probe** The schedule is effectively flat inside a real session. Seed `'1'`, buyer profile
  (per-round 1.5%), fair 500c, relationship 70: counters for rounds 1..5 are
  `493, 493, 494, 494, 495` cents. With `maxRounds = 4` the counterparty moves ~2 cents while its
  acceptance threshold is ~564 cents (see stage 4). The "geometric convergence" is real
  mathematically but not observable in a session - the agent learns almost nothing from counters.
- **source-verified** The formula interpolates from the *opening quote* to the reservation, but each
  per-round step is a percentage of the *remaining gap*. With a 10% reservation spread and a
  ~1.5% initial concession the gap is only ~13% of price, so 4 rounds remove ~6% of it.
  `lat.md/enterprise-economics.md` describes the rounds as "against seededReservationPriceCents",
  which overstates what a 4-round session can show.
- **source-verified** The schedule is not persisted per round; it is recomputed from the session and
  the current catalog profile. A catalog/profile change between calls would silently shift the
  next counter (not reachable mid-run with a frozen catalog, but a latent coupling).
- **source-verified** The relationship score rises by 2 on every conceded round
  (`negotiation.ts:567-572`), but the counterquote just computed used the pre-round score, so the
  feedback is one round late - again invisible in a 4-round session.

## Fixes

1. Calibrate the concession to the session length, e.g. interpolate on `round/maxRounds` (or
   publish `per_round_concession_pct` as "share of remaining gap per session"), so a 4-round
   profile visibly converges. The `negotiation-average-concession` band
   (`validity/calibration-bands-late.ts:36-45`) should then be checked against the shipped
   profiles.
2. Persist the counterparty counter per round on the session (it is already appended as an offer;
   keep it authoritative rather than recomputing from the profile).
3. Update `lat.md/enterprise-economics.md#Options and negotiation` to describe the actual
   product-of-concessions schedule and its session-length limit.
