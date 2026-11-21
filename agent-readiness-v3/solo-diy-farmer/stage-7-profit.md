# Stage 7 — Profit over the fixed-seed 365-day solo year

## Intended behavior (lat.md / README)

`README.md:3-7` states plainly that the published 365-day reference "shows the shipped scripted driver is not reliably profitable across fixed seeds" and FarmBench "is therefore not yet a complete, proven-playable scored benchmark"; the reference is "evidence, not a profitability claim." `lat.md/validity-evidence.md#Baselines` says `scripts/check-reference-year.ts` verifies opening/terminal NAVs, profit cents, and harvested-lot counts but does not enforce a profitability floor because the shipped economics do not clear one. `lat.md/scoring.md#NAV and outcomes` says scoring returns both holding and forced-liquidation bases.

## Measured results (no hires, seed 1 / reference seeds)

| Run | Opening NAV | Terminal NAV | Profit | Outcome | Crop revenue |
|---|---:|---:|---:|---|---:|
| Shipped `scripted_farm_year --seed 1` (re-run in this audit) | 26,586,000¢ | 20,951,406¢ | **−5,634,594¢** | completed | 439,926¢ |
| `docs/reference/scripted-year-baseline.json` seeds 1 / 2 / 3 | 26,586,000¢ each | 20,951,406 / 21,485,675 / 21,657,222¢ | −5,634,594 / −5,100,325 / −4,928,778¢ | completed | one harvested lot each, `profitable: false` |

No fixed seed ends with positive NAV. The strict no-hire strategy executes its loop correctly but fails the profitability test.

## What works now

- The scoring path is sound: `src/farmbench/engine/scoring.ts#scoreFarmRun` returns both bases, `bankruptcyReason` gates terminal behavior, and NAV is computed identically from snapshots (`lat.md/scoring.md#NAV and outcomes`). The negative result is a real economics outcome, not a scoring/settlement failure.
- FIXED since v1 — the former NAV mint is gone: machinery resale/repair use a stable `fullConditionValueCents` basis and harvest yield is `yieldPotentialPerAcre × cumulativeQuality` with capped nutrient export (`lat.md/validity-evidence.md#Baselines`). The current baseline is 0/3 profitable.
- FIXED since v2 — the loop now settles real crop cash (stage 6: 439,926¢ crop + 496,332¢ egg revenue on seed 1), and the reference gate is reproducible: `scripts/check-reference-year.ts:26-59` recomputes hashes, outcome, `profitable`, and numeric NAV/profit/lot fields against a fresh driver run.
- Capacity is sufficient to execute the loop: solo `effectiveCrew: 1`, 10 machines, 16 rounds/day; owner hours were not the binding constraint in the seed-1 run.

## What is broken or missing now

1. **No profitability floor is enforced (S11, Critical, still-open).** `scripts/check-reference-year.ts:37-58` checks only recorded-vs-computed values; it never asserts `profitCents > 0`. The benchmark can ship a three-seed reference in which every run loses 4.9–5.6M¢. This is explicitly out of scope for a local code fix per the brief: it requires external economic data / a product decision.
2. **Fixed-cost/yield calibration is still wrong (S11).** `docs/reference` loses roughly $50k/yr: ~900,000¢ rent plus feed/fuel/wear/insurance/interest exceed the ~936k¢ crop+egg revenue of one 40-acre field and 60 layers. Setting defensible replacement values for `src/farmbench/catalog/economics.ts#grossRevenueCentsPerAcre`/`#seedCostCentsPerAcre`, rent tiers (`lat.md/land-water.md`), and `src/farmbench/engine/yield.ts#yieldPotential/#harvestedYield` needs external data, not an arbitrary constant.
3. **No dedicated no-hire regression persona.** The solo strategy is inferred from the generic scripted driver rather than measured continuously by a persona that provably never calls hire/delegate/contractor tools (`src/farmbench/runner/personas.ts#PERSONA_IDS`). The new `allowExternalLabor` flag (stage 2) makes such a persona cheap to add.
4. **Doc drift remains in one place (S12).** `lat.md/validity-evidence.md:11` still contains the stale "profitable on one of the three seeds" clause; the rest of the docs now match the driver.

## Exact fixes

- Calibrate profit drivers with external data so a correctly executed 40-acre corn + layer year clears rent and overhead within the 10h/day owner budget: `src/farmbench/catalog/economics.ts#grossRevenueCentsPerAcre/#seedCostCentsPerAcre`, rent tiers (`lat.md/land-water.md`, `Story County` calibrated tiers), `src/farmbench/engine/yield.ts#yieldPotential/#harvestedYield`.
- Then add a profitability floor to `scripts/check-reference-year.ts` (e.g., `profitCents > 0` for the three fixed seeds) and regenerate `docs/reference/scripted-year-baseline.json` with `bun run reference:year` under the golden/CHANGELOG comparability protocol.
- Add a no-hire persona/driver to `src/farmbench/runner/personas.ts` that sets `allowExternalLabor: false` and never calls `hire_worker`/`assign_task`/`delegate_work_order`/`hire_contractor`, with an asserted outcome band.
- Correct the stale clause in `lat.md/validity-evidence.md:11`.

Cross-reference: [findings-and-fixes.md](findings-and-fixes.md) (S10, S11, S12), [stage-6](stage-6-production-and-sale.md).
