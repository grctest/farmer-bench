# Guardian dog entity audit (source-only)

Audit of FarmBench's `guardian_dog` working animal ("Guardian dog") as one
end-to-end protective asset. Ruleset: `realism_v1` (the only mode). Recorded
persona: seed `7`, default opening scenario, 365-day horizon, up to 4 working dogs
guarding livestock/poultry enterprises. No seed was run: runtime behavior is **not
re-probed** (no dispatcher probe, no live model provider, no full test suite, per
the re-run rules).

## Verdict

- **Overall: Partially functional.**
- **Technical support: partial.** The dog is catalogued at 40,000 c/head with a
  4-head species cap, the guardian-walk chore and yard siting are live, and the
  predation seam is real: `predationRisk` consumes assigned, freshly walked, healthy
  dogs, and a dead or stale dog contributes zero. The no-sale identity is not
  enforced (the auction outlet pays cash at book value) and the persisted
  `workingAnimal` flag has no reader.
- **Economic viability: not verified.** Whether 4 dogs at 160,000 c plus walks and
  feed beat the avoided predation loss needs a fixed-seed paired run; none was
  executed. The seam changes a real loss figure in source, but the magnitude is
  unproven.

## Finding counts

| Severity | Count |
|---|---|
| Critical | 1 |
| High | 0 |
| Medium | 1 |
| Low | 7 |

The Critical row is the brief-mandated classification for any cash path that pays
for a dog (GD-04); economically the path recovers book value rather than minting
unbounded money - see the finding for the exact bound.

## Stage index

| # | Stage | Document | Status |
|---|---|---|---|
| 1 | Identity, catalog and acquisition | [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md) | Fully functional (source) |
| 2 | Housing and siting | [stage-02-housing-siting.md](stage-02-housing-siting.md) | Partially functional |
| 3 | Ration and nutrition | [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md) | Fully functional (source) |
| 4 | Weather and thermal | [stage-04-weather-thermal.md](stage-04-weather-thermal.md) | Partially functional |
| 5 | Health and biosecurity | [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md) | Partially functional |
| 6 | Lifecycle timing (none by design) | [stage-06-lifecycle.md](stage-06-lifecycle.md) | Fully functional (absence enforced) |
| 7 | Daily chores | [stage-07-daily-chores.md](stage-07-daily-chores.md) | Partially functional |
| 8 | Products and grading (none by design) | [stage-08-products-grading.md](stage-08-products-grading.md) | Partially functional (auction leak) |
| 9 | Sell, cull and price (not applicable) | [stage-09-sale-cull.md](stage-09-sale-cull.md) | Not functional (auction pays) |
| 10 | Byproducts and manure | [stage-10-manure-byproducts.md](stage-10-manure-byproducts.md) | Fully functional (source) |
| 11 | Death, disposal, disease failure | [stage-11-death-disposal.md](stage-11-death-disposal.md) | Partially functional |
| 12 | Profit, invariants, repeatability, predation proof | [stage-12-profit-predation.md](stage-12-profit-predation.md) | Not verifiable (economic); predation seam source-verified |

Findings are ranked in [findings-and-fixes.md](findings-and-fixes.md); method and
limits are in [verification.md](verification.md).

## Evidence classes

Every material claim is **source-verified**, **committed-artifact**,
**runtime-probed** (none here) or **historical**. Source-derived reasoning can
prove a gap; it cannot prove a dispatcher path succeeds.
