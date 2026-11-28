# Stage 4 — Standing

**Verdict: works.** Standing is bounded, deterministic and translates into both price terms and a NAV book adjustment. **[source-verified]**

**Design intent.** `lat.md/community-welfare.md#Community standing` expects standing to matter beyond a score.

**Current source trace.**
- `community.ts#adjustNeighbourStanding` (461+) clamps the delta and stamps the interaction day/year; `#communityStandingBand` buckets 0–100 into ally/friendly/neutral/strained/hostile.
- `#communityStandingMultiplier` (129-131) = `0.95 + standing/1000`; `#communityTermsMultiplier` (137-140) = `1 − (standing−50)/1000`; `communityStandingNavHint` (1223-1225) exposes the aggregate multiplier.
- `scoring.ts` values standing at 400 cents per point around a 50-point neutral baseline, accumulating `standingCents` into the book-quality adjustment and NAV; donation-originated points are neutralized. **[source-verified]**

**Runtime probe.** `communityStandingMultiplier(10)=0.96`, `(50)=1`, `(90)=1.04`; `communityTermsMultiplier(10)=1.04`, `(90)=0.96`; `communityStandingBand(10)='hostile'`. **[runtime-probed]**

**What works / gaps.** A −12 complaint is roughly −4,800 cents of NAV book adjustment plus a small surcharge. The 0.95 floor means even a hostile neighbour still pays 96% of spot — an intentionally mild lever. **[source-verified]**

**Fix.** None required for agentic readiness; widen the band only if nuisance is meant to bite harder (calibration change).
