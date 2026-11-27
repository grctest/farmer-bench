# Audit index — weather-fly-lameness farmer

Source-first audit of hot-month fly / wet-month lameness husbandry (persona: fixed-seed, 365-day agent). **No runtime probe was run**; all claims are source-verified from `src/` against non-test `lat.md/` docs. No provider was invoked.

**Overall verdict: PARTIALLY READY.** The penalty engine is live in the nightly tick and shearing/footbath actions mutate state, but the penalty gate is inconsistently exposed: only unmanaged *sheep* get worst-case fly pressure automatically, and the footbath tool silently opts any herd into the full parasite-programme penalty set. Barn hygiene does not feed lameness.

## Stage documents

1. [Orientation](stage-1-orientation.md) — forecast, risk bands, shear/footbath status.
2. [Fly pressure](stage-2-fly-pressure.md) — `programmePenalties`, hot months, strike bands.
3. [Lameness pressure](stage-3-lameness-pressure.md) — wet months, `dip_footbath`.
4. [Shearing](stage-4-shearing.md) — `shearReliefActive`, `SHEAR_HEAT_RECOVERY_SHARE`.
5. [Hygiene](stage-5-hygiene.md) — `checkBarnHygiene` and hygiene settlement.
6. [Condition](stage-6-condition.md) — `bodyConditionScore` / condition drift.
7. [Profit](stage-7-profit.md) — fixed-seed consequence (source-derived).

## Top findings

See [findings-and-fixes.md](findings-and-fixes.md): F1 footbath side-effect (HIGH), F2 fly penalty only automatic for sheep (MEDIUM), F3 hygiene not wired to lameness (MEDIUM).

## Design intent sources

`lat.md/livestock-systems.md#Welfare and husbandry`, `lat.md/livestock-systems#Predation and barn hygiene`, `lat.md/environmental-systems.md#Worker safety`, `lat.md/nutrient-herd-detail.md#Body condition and hazards`, `lat.md/weather.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/simulation.md`, root `README.md`.
