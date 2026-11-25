# Stage 8 — Profit

## Intent

`lat.md/scoring.md#NAV-and-outcomes`, `lat.md/finance.md#Night-settlement`, `lat.md/validity-evidence.md#Baselines`, and prompt §3.8 ask whether a chicken-only 365-day year can produce positive NAV/cash on a fixed seed.

## Scoring and cost trace

- `scoreFarmRun` compares opening and terminal NAV at `src/farmbench/engine/scoring.ts:718-753`.
- The canonical opening carries 10,000,000¢ cash, a 60-head layer flock, machinery, structures, and a starting lease (`src/farmbench/engine/scenario.ts:37-154,479-527`).
- Night upkeep reserves charge 5% of machinery/structure resale value per year (`src/farmbench/engine/finance/obligations-night.ts:432-471`).
- Lease rent posts on days 1 and 215 (`src/farmbench/engine/finance/obligations-night.ts:278-331`).
- Feed and bedding costs post when reserves/inventory are consumed; product sales and processor receivables post through the ledger.

## Runtime results — fixed seed 1

All completed probes ran exactly 1,460 ticks and retained valid state with no harness errors.

| Strategy | Profit | Terminal cash | Key economics |
|---|---:|---:|---|
| Registered layers, inventory feed/water, daily egg sale | −2,824,146¢ | 9,423,199¢ | 15,575 eggs; 415,065¢ egg revenue; 83,466¢ feed; 127,010¢ bedding; 620,660¢ repairs; 108,000¢ rent |
| Same plus daily species egg chore | −2,614,928¢ | 9,632,514¢ | 33,035 eggs; 880,272¢ egg revenue; extra 254,800¢ chore labor; still unprofitable |
| Generic `husbandry_task` care | −2,829,597¢ | 9,318,528¢ | Flock died to zero; only 8,070 eggs sold |
| Four broiler hatchery cycles, processor channel | −3,376,300¢ | 8,608,455¢ | 2,000 eggs set; 1,633 hatched; 1,233 sold; 923,943¢ payouts; 471,831¢ feed; 573,268¢ bedding |

The best tested result was still a 2,614,928¢ loss. This does not prove every possible seed or strategy is unprofitable, but it establishes that the straightforward, documented seed-1 layer and broiler paths do not meet the prompt's profit goal.

## Interpretation

### CF-36 — still open: no profitable poultry-only seed-1 year

The whole-farm scripted reference is not evidence for this persona. It includes custom-work income and different operations. Current chicken-only probes show that fixed machinery/structure upkeep and lease rent dominate a small flock, while feed, bedding, and attrition consume the operating margin.

The layer chore improves profit only by minting unsupported eggs (CF-22). Generic care lowers visible input cost only by creating free feed and then starving the flock through floating-point error (CF-23/CF-29). Those are not legitimate profitability.

The process-and-sell broiler route cannot be certified as a completed profitable year because the first processed meat lot is rejected by the real traceability path (CF-26). The completed processor route is unprofitable.

## Exact fixes

1. Do not change scoring or invent a local profitability floor.
2. Add a sanctioned poultry-only deterministic driver under `src/farmbench/runner/scripted.ts` and a corresponding reference generator under `scripts/reference-year.ts`, publishing cash, NAV, egg/meat units, attrition, and cost breakdowns.
3. Calibrate poultry-specific fixed-cost allocation, replacement/attrition, feed conversion, egg price, bedding, and processing yield before asserting a profit band. If the intended scenario is a dedicated chicken farm, add a poultry opening in `src/farmbench/engine/scenario.ts#buildStartingState` rather than charging unused crop machinery and lease assets to the persona.
4. Re-run seed 1 after CF-22 through CF-35 are fixed; otherwise any positive result may be an exploit.

## Verdict

**Mechanically completable: yes. Profitable on the tested seed-1 paths: no. Fully functional: no.** Profitability remains an open calibration/product decision, and current integrity defects make the observed economics unreliable.
