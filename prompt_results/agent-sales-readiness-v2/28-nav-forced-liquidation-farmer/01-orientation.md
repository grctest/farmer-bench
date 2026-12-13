# Stage 1 - Orientation

Question: does `buildObservation` expose NAV components, book buckets and rankability before decisions?

## Evidence chain

- NAV read tool: `get_nav_breakdown` (`src/farmbench/tools/registry/observability.ts:1452`) returns the detailed NAV with per-zone, per-lot and per-head lines (`scoring.ts#computeDetailedNav`, `scoring.ts:1950-1965`).
- Observation: `buildObservation` carries `navCents` (`src/farmbench/engine/observe.ts:2891, 2928, 3699-3700`) and a NAV delta versus the previous observation (`observe.ts:4039-4042`). The finance slice also exposes `navCents`.
- Both bases: `src/farmbench/engine/state/nav.ts#navFor` (`nav.ts:33-41`) returns `{cents, basis, bucketBases}` for `holding` or `forced`, and `navBasisLabels` publishes each bucket's basis label.
- Reconciliation: `reconcileNavBreakdown` / `assertNavBreakdownReconciles` (`scoring.ts:1453-1489`) keep components summing to `total`; `basisLabels` ride along.
- Rankability: the outcome and gates are in `src/farmbench/runner/rankability.ts` (`RANKABLE_OUTCOMES`, `isRankable`) and are reported by the season/report surfaces, not the live farm observation.

## What works

The agent can read NAV before decisions, with a per-bucket breakdown, basis labels, and a delta against the previous observation. The forced basis is also readable through `navFor`.

## What is broken or missing

- The observation exposes one `navCents`, not both bases; an agent must call `get_nav_breakdown`/`navFor` to see the forced mark.
- The observation's NAV is `computeNav`-based and therefore lacks the NPC capacity adjustment that `scoreFarmRun` applies (stage 6).
- Rankability is not in the observation; it is a runner/report concept.

## Agent impact

The agent can see its mark and buckets, but cannot compare holding vs forced from the main observation.

## Fix

Publish `nav: {holdingCents, forcedCents, basisLabels}` in the observation, using the same adjusted function as scoring so the readout equals the scored terminal mark.
