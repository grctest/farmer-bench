# Stage 4 — Standing

**Verdict: Works.** Standing is bounded, deterministic and translates into both price terms and a NAV book adjustment.

**Design intent.** `lat.md/community-welfare.md` expects standing to matter beyond a score.

**Source-verified trace (S).**
- `community.ts#adjustNeighbourStanding` (`:461-484`) clamps the delta and stamps the interaction day/year; `#communityStandingBand` (`:119-126`) maps 0–100 to ally/friendly/neutral/strained/hostile.
- `#communityStandingMultiplier` (`:129-131`) = `0.95 + standing/1000`; `#communityTermsMultiplier` (`:137-140`) = `1 − (standing−50)/1000`.
- `scoring.ts#...` values standing at `STANDING_CENTS_PER_POINT = 400` around `NEUTRAL_STANDING_POINTS = 50` (`:256-259`), accumulating `standingCents` (`:399-423`) into the book-quality adjustment and NAV (`:505-515`). Donation-originated points are neutralized at `:407-418`.

**Runtime probe (R).** `communityStandingMultiplier(10)=0.96`, `(50)=1`, `(90)=1.04`; `communityTermsMultiplier(10)=1.04`, `(90)=0.96`; `communityStandingBand(10)='hostile'`.

**What works / gaps.** A −12 complaint is roughly −4,800 cents of NAV book adjustment plus a small surcharge. Gap: `communityStandingMultiplier`'s 0.95 floor means even a hostile neighbour still pays 96% of spot — the price lever is intentionally mild.

**Fix.** None required for agentic readiness; if nuisance is meant to bite harder, scale `STANDING_CENTS_PER_POINT` or widen the multiplier band in `community.ts#communityStandingMultiplier` (calibration change, not an audit fix).
