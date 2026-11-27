# Audit index — seasonal-predation farmer

Source-first audit of seasonal predation and disease losses (persona: fixed-seed, 365-day agent). **No runtime probe was run**; all claims source-verified from `src/` against non-test `lat.md/` docs.

**Overall verdict: PARTIALLY READY.** Seasonal bands, introductions, nightly kills and event flags are all live, and hygiene/night-penning actions mutate state. The observation layer, however, reports only *past* event counts as the risk band while a correct forward `predationRiskView` exists on a different tool — so the agent is warned after the loss.

## Stage documents

1. [Orientation](stage-1-orientation.md) — calendar, band, exposure, housing/hygiene status.
2. [Seasonal risk](stage-2-seasonal-risk.md) — `predationRisk`, `PREDATOR_PROFILES`.
3. [Introductions](stage-3-introductions.md) — `predationIntroductionMultiplier`, fox_raid/wildlife flags.
4. [Housing and hygiene](stage-4-housing-and-hygiene.md) — `checkBarnHygiene`, night penning.
5. [Nightly losses](stage-5-nightly-losses.md) — predation + disease settlement.
6. [Observation](stage-6-observation.md) — risk-band delivery timing.
7. [Profit](stage-7-profit.md) — fixed-seed consequence (source-derived).

## Top findings

See [findings-and-fixes.md](findings-and-fixes.md): F1 observation band is historical (HIGH), F2 two divergent risk projections (MEDIUM), F3 hygiene only feeds disease not kills (LOW/by-design).

## Design intent sources

`lat.md/livestock.md#Herds`, `lat.md/community-welfare.md#Housing and pasture`, `lat.md/events-markets.md#Events`, `lat.md/livestock-systems.md#Predation and barn hygiene`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/simulation.md`, root `README.md`.
