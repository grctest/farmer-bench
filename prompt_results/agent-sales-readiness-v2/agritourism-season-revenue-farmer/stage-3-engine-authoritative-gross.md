# Stage 3 — Engine-authoritative gross

**Question.** Is the gross engine-derived and standing-scaled, with the caller
rate and headcount ignored?

**Status: engine-priced and standing-scaled; the settled amount is truncated by
the shared ancillary cap** (`source-verified`, `runtime-probed`).

## Authority

`hostAgritourism` (`src/farmbench/engine/diversified-enterprises.ts`) is the one
price authority:

```ts
const standing = averageCommunityStanding(state);
const standingFactor = communityStandingMultiplier(standing); // 0.95 + standing/1000
const grossRevenueCents = Math.round(offering.pricePerHeadCents * heads * standingFactor);
```

The registry handler (`src/farmbench/tools/registry/diversification.ts`) reads
only `offeringId`/`offering_id` and `heads`; there is no rate argument. A caller
`priceCents` argument passes the generic schema but is never read: the
dispatcher's `assertSourceDerivedArgs` echo added `ignoredArgs: ["priceCents"]`
and the settled revenue was unchanged (3,600c for 2 heads).

## Standing scaling

`communityStandingMultiplier` (`src/farmbench/engine/community.ts`) is monotone
`0.95 + standing/1000` over the rounded average of all neighbours. Probe with
every neighbour lifted to standing 90: `standingFactor 1.04`, 3 heads of
`u_pick` → `grossRevenueCents 5616` (= 5,400 × 1.04), `ancillaryCapped: false`,
cash `+5,616` revenue against `−540` labour. At the default standing 50 the
factor is exactly 1.0.

## The cap truncates the headline gross

The settled revenue is not the gross:

```ts
const capped = cappedAncillaryIncomeCents(grossRevenueCents, phase);
const revenueCents = Math.min(capped.incomeCents, remainingPhaseCap, seasonRemainingCents);
```

`phaseAncillaryCapCents` is the *off-farm wage* cap
(`src/farmbench/engine/ancillary-income.ts`): morning 6,000, afternoon 9,000,
evening 4,500 cents, with a 4,000,000-cent season ceiling shared with
`record_ancillary_income` and custom work (same `extendedSystems.ancillary`
seam).

| Call (day 200, seed 1) | Gross | Paid | Labour | Net cash |
|---|---|---|---|---|
| `u_pick` × 4 heads | 7,200 | 6,000 | 720 | +5,280 |
| `u_pick` × 60 heads | 108,000 | 6,000 | 10,800 | −4,800 |
| `u_pick` × 3 heads, standing 90 | 5,616 | 5,616 | 540 | +5,076 |

Consequences:

- The cap binds at **4 heads of `u_pick`** (7,200 > 6,000). Above that, extra
  heads buy only more labour cost, never more revenue. Hosting 60 heads is a
  net loss of 4,800c.
- The 20-head policy gate and the standing multiplier are therefore
  economically near-dead: the factor can move at most ±5% of a 6,000c phase
  cap.
- The tool is at least honest about it: the response returns both
  `grossRevenueCents` and `ancillaryCapped: true`, plus `dominanceTripped` and
  `seasonRemainingCents`.

## Also worth noting

- `ancillaryDominanceGuard` is computed and reported as `dominanceTripped` but
  is **advisory only** — it changes no state and refuses nothing, despite the
  `lat.md` wording that it "stops ancillary income from dominating the score".
- The reported `seasonRemainingCents` is the post-call remaining room, not the
  room before the event.
- `standingDelta` is applied to `state.neighbours[0]` only (probed: the delta
  lands on `neighbour-hansen`), while the *price* factor is the average over all
  seven neighbours. With one neighbour gaining +1 per event, the rounded average
  does not move for the first three events, so the standing factor stays at 1.0
  in practice.
