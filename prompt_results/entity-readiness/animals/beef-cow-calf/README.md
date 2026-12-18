# Beef cow-calf (`beef_cow_calf`) entity readiness

Source-first, read-only audit of FarmBench for the single entity **`beef_cow_calf`**
("Beef cow-calf"), per `prompts/plan-prompt/animals-03-beef-cow-calf.md`.

## Overall verdict: Partially functional

- **Technical support:** Supported end to end in source for the main loop
  (acquisition → pasture/hay barn → hay+mineral ration → THI fertility → breeding
  and 283-day gestation → Night calving with dystocia → colostrum action →
  dehorn/castrate/tag routines → weaning → calf/cull sale → manure → death and
  disposal). Defects below break several advertised gates. **No runtime probe was
  authorized or performed**, so no runtime success is claimed.
- **Economic result:** **Not established.** A source-only audit cannot prove
  herd profitability, and two High findings (wean gate, growth ceiling)
  materially distort the herd's feed-cost-to-gain and calf-value economics.
  Neither the scripted reference year nor a single seed speaks for this herd.

## Recorded scenario (reasoned about, not run)

| Field | Value |
| --- | --- |
| Seed | `beef-cow-calf-audit-7` (chosen for this audit; no runtime probe) |
| Ruleset | `realism_v1` (the only ruleset; livestock detail `individual`) |
| Opening scenario | canonical `standard` opening, difficulty `standard`, observability `full` |
| Horizon | 365 days / 1,460 ticks (one crop year, four phases/day) |

## Finding counts

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 2 |
| Medium | 5 |
| Low | 4 |
| **Total** | **11** |

## Three most important findings

1. **BF-01 (High)** — The weaning gate reads the herd's (dam's) `daysSinceBirth`
   and whole-herd `avgWeightKg`, not the calf's age/weight, so a newborn is
   instantly weanable on any herd with a recorded age (and never weanable on an
   ageless herd).
2. **BF-02 (High)** — The published *daily* growth ceiling (`cohortGrowthPotentialKg`)
   is applied on every phase tick, so fed cattle gain up to ~4x the published
   peak daily gain and reach market weight far earlier than the 540-day curve.
3. **BF-04 (Medium)** — The 60-day voluntary rebreeding wait is measured from the
   dam's lifetime age (or skipped when no age is recorded) instead of days since
   calving, so the 343-day target calving interval is not enforced after a
   natural Night calving.

## Index

| Document | Section-3 stage |
| --- | --- |
| [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md) | 1. Identity, catalog and acquisition |
| [stage-02-housing-siting.md](stage-02-housing-siting.md) | 2. Housing and siting: best and worst |
| [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md) | 3. Ration and nutrition: good and bad |
| [stage-04-weather-thermal.md](stage-04-weather-thermal.md) | 4. Weather and thermal conditions |
| [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md) | 5. Health and biosecurity |
| [stage-06-breeding-lifecycle.md](stage-06-breeding-lifecycle.md) | 6. Breeding and lifecycle timing |
| [stage-07-daily-chores.md](stage-07-daily-chores.md) | 7. Daily management chores |
| [stage-08-products-grading.md](stage-08-products-grading.md) | 8. Products and quality grading |
| [stage-09-sell-cull.md](stage-09-sell-cull.md) | 9. When to wean, sell or cull |
| [stage-10-manure.md](stage-10-manure.md) | 10. Byproducts and manure |
| [stage-11-death-disposal.md](stage-11-death-disposal.md) | 11. Death, disposal and disease failure |
| [stage-12-profit-invariants.md](stage-12-profit-invariants.md) | 12. Profit, invariants and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](verification.md) | Method, evidence classes, limits, stale prompt notes |

## Evidence classes

Every material claim in the stage documents is labeled **source-verified**
(current `src/`), **committed-artifact** (catalog JSON, `lat.md`, `CHANGELOG.md`),
**runtime-probed** (none here), or **historical** (prior reports). Runtime
behavior is **not re-probed** throughout: no tests, check chain or model
provider were run, per the operator constraint.
