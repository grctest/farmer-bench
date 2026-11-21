# Stage 7 — Profit over the fixed-seed 365-day solo year

## Intended behavior (lat.md / README)

`README.md:3-5` states plainly that the published 365-day reference "shows the shipped scripted driver is not reliably profitable across fixed seeds" and FarmBench "is therefore not yet a complete, proven-playable scored benchmark"; the reference is "evidence, not a profitability claim." `lat.md/validity-evidence.md#Baselines` says `scripts/check-reference-year.ts` verifies opening/terminal NAVs, profit cents, and harvested-lot counts but "does not yet enforce a profitability floor because the shipped economics do not clear one on all fixed seeds." `lat.md/scoring.md#NAV and outcomes` says scoring always returns both holding and forced-liquidation bases.

## Measured results (no hires, seed 1 / reference seeds)

| Run | Opening NAV | Terminal NAV | Profit | Outcome | Crop revenue |
|---|---:|---:|---:|---|---:|
| Shipped `scripted_farm_year --seed 1` (re-run in this audit) | 27,486,000¢ | 21,936,166¢ | **−5,549,834¢** | completed | 0¢ (lot rejected) |
| `docs/reference/scripted-year-baseline.json` seeds 1 / 2 / 3 | 27,486,000¢ each | 21,936,166 / 22,478,880 / 22,627,836¢ | −5,549,834 / −5,007,120 / −4,858,164¢ | completed | one harvested lot each, `profitable: false` |
| v1 dried+hauled solo probe (historical, not re-run in v2) | 27,486,000¢ | 21,609,741¢ | −5,876,259¢ | completed | 411,642¢ |

No fixed seed in the shipped artifact ends with positive NAV. The strict no-hire strategy fails the profitability test even when the production loop is executed correctly.

## What works now

- The scoring path itself is sound: `src/farmbench/engine/scoring.ts#scoreFarmRun` returns both bases, `bankruptcyReason` gates terminal behavior, and NAV is computed identically from snapshots (`lat.md/scoring.md#NAV and outcomes`). The negative result is a real economics outcome, not a scoring/settlement failure.
- FIXED since v1 — **the former NAV mint is gone**: machinery resale and repair quotes now scale from a stable `fullConditionValueCents` basis, and harvest biological yield is computed from `yieldPotentialPerAcre × cumulativeQuality` with capped nutrient export (`agent-readiness/implementation-status.md` second pass; `lat.md/validity-evidence.md#Baselines`). The reference baseline was regenerated and is 0/3 profitable; the seed-to-seed spread is no longer a low-condition repair artifact.
- The solo production loop completes: planting, harvest, egg collection, and sales mutate state and settle (stage 6). The reference gate is reproducible: `scripts/check-reference-year.ts:40-49` recomputes NAVs, profit, and lot counts against a fresh dispatcher run (it checks recorded-vs-computed `profitable` and `profitCents`, not a positive-profit requirement).

## What is broken or missing now

1. **No profitability floor is enforced (S11, Critical).** `scripts/check-reference-year.ts:40-49` deliberately checks only that recorded values match a fresh run; it never asserts `profitCents > 0`. The benchmark can ship a three-seed reference in which every run loses 4.8–5.6M¢. A no-hire agent cannot be judged "agentic ready" when the reference itself proves the strategy is unprofitable.
2. **Fixed-cost/yield calibration is still wrong (S11).** `docs/reference` loses ~$50k/yr: household draw $3,000/month and $225/acre rent plus feed exceed the revenue of one 40-acre field (`agent-readiness/implementation-status.md` "Remaining work" item 1). Setting defensible replacement values needs external agronomic/economic data, not an arbitrary local constant change.
3. **Owner hours are not the binding constraint in practice (S11/S4).** `SUSTAINABLE_DAILY_HOURS = 10` (`src/farmbench/engine/wellbeing-system.ts:11`) never bound the seed-1 strategy (v1 ended with fatigue 0), yet the year still lost money. Capacity still reports 2 crew for a solo farm (`src/farmbench/engine/scheduler/capacity.ts:34-38,65`), and the calendar gives 16 rounds/day. Capacities are sufficient to execute the loop; the economics are not sufficient to reward it.
4. **Docs disagree with the artifact (S10/S11).** `lat.md/validity-evidence.md:11` says the scripted baseline is "profitable on one of the three seeds" (while the same line later says the regenerated reference is unprofitable on all three) and claims the driver dries and delivers; `lat.md/runner-scripts.md:11` repeats the drying/hauling claim. `agent-readiness/implementation-status.md:45-47` claims the grain-sale path was fixed. None of these match the current driver/JSON, which this audit re-verified.
5. **No dedicated no-hire regression persona exists.** The solo strategy is inferred from the generic scripted driver rather than measured continuously by a persona that provably never calls hire/delegate/contractor tools (`src/farmbench/runner/personas.ts#PERSONA_IDS`).

## Exact fixes

- Calibrate profit drivers first: `src/farmbench/catalog/economics.ts#grossRevenueCentsPerAcre/#seedCostCentsPerAcre`, rent tiers in `lat.md/land-water.md` (`Story County` calibrated tiers), `src/farmbench/engine/yield.ts#yieldPotential/#harvestedYield`. Goal: a correctly executed 40-acre corn + layer year clears rent and overhead with margin under the 10h/day owner budget.
- Add a profitability floor to `scripts/check-reference-year.ts` (start with `profitCents > 0` on all three fixed seeds once calibration supports it), then regenerate `docs/reference/scripted-year-baseline.json` with `bun run reference:year` under the golden-update/CHANGELOG comparability protocol.
- Apply the stage-6 driver fix (dry + retry + `scheduleHaul: true`) before re-baselining, so the reference demonstrates a settled crop sale rather than a rejected lot.
- Correct the stale doc claims in `lat.md/validity-evidence.md:11`, `lat.md/runner-scripts.md:11`, and `agent-readiness/implementation-status.md:45-47`.
- Add a no-hire persona/driver to `src/farmbench/runner/personas.ts` that never calls `hire_worker`, `assign_task`, `delegate_work_order`, or `hire_contractor`, and assert its outcome band.

Cross-reference: [findings-and-fixes.md](findings-and-fixes.md) (S10, S11, S12), [stage-6](stage-6-production-and-sale.md).
