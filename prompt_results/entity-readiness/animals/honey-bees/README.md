# Honey bees (`bees`) - entity readiness audit

- Prompt: `prompts/plan-prompt/animals-09-honey-bees.md`
- Evidence basis: source-first. No runtime probe, test or live model provider was run. Nothing here is **runtime-probed**; every behavioural claim is **source-verified** (current code) or **committed-artifact** (catalog JSON, docs) or **historical** (prior reports, CHANGELOG).
- Persona/horizon recorded for arithmetic only: seed `bees-audit-1`, ruleset `realism_v1`, opening scenario = canonical standard farm with no apiary, horizon = 365 days / 1,460 ticks, difficulty `standard`, observability `full`, livestock detail `individual`.
- No `bun test`, check chain or provider was invoked (operator constraint).

## Verdict

- **Overall: Partially functional.**
- **Technical support:** partially functional. The core colony loop is live at source - `manage_bees establish` is the real acquisition path, the daily apiary system advances population/health/mites/queen/feed/winter, honey is graded from persisted state, pollination reaches crop value, pollination contracts settle and reconcile on colony loss, and apiary state/value is observed and scored. But the split-recovery gate is unreachable (HB-02), bee chores bind no worker (HB-01), queen recovery never ends (HB-04), smoke mitigation is double-applied (HB-07), and there is no pre-establishment siting preview (HB-14).
- **Economic viability:** **not established**. No runtime probe is authorized. Source-derived arithmetic (stage 13) shows 30-colony establishment alone costs 750,000¢ against a calibrated honey/pollination upside of roughly the same order, with ~30% winter loss and a 200 kg default extraction line; neither generic reference profitability nor one seed can establish this entity's profitability.

## Finding counts

- Critical: 0
- High: 1 (HB-02)
- Medium: 8 (HB-01, HB-04, HB-06, HB-07, HB-08, HB-09, HB-14, HB-15)
- Low: 8 (HB-03, HB-05, HB-10, HB-11, HB-12, HB-13, HB-16, HB-17)

The full list with fixes and regression scenarios is in `findings-and-fixes.md`; the evidence matrix for the prompt's named symbols is in `verification.md`.

## Stage index

| # | Document | Verdict |
|---|---|---|
| 1 | `stage-01-identity-acquisition.md` | pass |
| 2 | `stage-02-siting-housing.md` | partial |
| 3 | `stage-03-ration-nutrition.md` | partial |
| 4 | `stage-04-weather-foraging.md` | pass (settlement) / partial (readout) |
| 5 | `stage-05-health-biosecurity.md` | partial |
| 6 | `stage-06-lifecycle-timing.md` | partial |
| 7 | `stage-07-daily-chores.md` | partial |
| 8 | `stage-08-products-grading.md` | partial |
| 9 | `stage-09-pollination-contracts.md` | partial |
| 10 | `stage-10-harvest-sell-cull.md` | partial |
| 11 | `stage-11-byproducts-hive-value.md` | partial |
| 12 | `stage-12-death-failure.md` | partial |
| 13 | `stage-13-profit-invariants.md` | not verifiable (economic) / partial (technical) |

## What a benchmark farmer can actually do today

Establish colonies (25000¢ each, 30 max), place/reposition them (near bloom 1.15x, move stress -3/-1), water/feed/treat/requeen/split, harvest graded honey in the evening, sell honey and hive products, and sign/settle pollination contracts on own fields. Winter loss, queen failure, Varroa, smoke taint, mowing blackout and spray drift all move persisted state. The gaps are the ones listed above - most importantly that a colony can be split repeatedly with no recovery cooldown and that no worker is ever bound to a bee chore.
