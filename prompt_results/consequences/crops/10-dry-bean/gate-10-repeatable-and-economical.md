# Gate 10 - Repeatable and economical

Verdict: **Partially functional (source-derived).** A second dry-bean season on the three-year rotation has the needed seams and guards, but repeatability and economics are not runtime-verified here.

Audit identity: seed 1, standard ruleset, 730-day reasoning, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `manage_storage`, `sell_spot` over two seasons |
| Registration and availability predicate | standard |
| Handler | `crop-completion.ts`; `crop-completion-harvest.ts` |
| Engine mutation | new stand each year; four-season history roll |
| Scheduler/Night caller | `clock.ts#advancePhase`; Night |
| Persisted state | `fieldHistory`, seedbank, lots, ledger |
| Observation/alert | rotation hints; planting window |
| Recovery action | rotation choice |
| Buyer/disposal gate | contract fallback 0.8 |
| Ledger/NAV settlement | `scoreFarmRun` dual-basis NAV |
| Source symbols | `crop-quality.ts#ROTATION_INTERVAL_YEARS` (dry_bean 3); `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` |
| Evidence class | source-verified; economics are estimates |

## Cost / viability sketch

| Item | Authority | Value |
|---|---|---|
| Seed | catalog seed product + 3,500 seeds/lb | catalog |
| Nitrogen | 40 lb/ac reference, legume fixation reduces demand, 15 lb/ac credit to the follower | catalog/engine |
| Hives | engine band 0.6 sensitivity even though the catalog says null (DB4) | engine |
| Revenue ceiling | 2,000 lb/ac x 35c/lb = 70,000c/ac gross | catalog arithmetic |
| Rotation | dry bean interval 3; shares Sclerotinia with sunflower | catalog/engine |

Support cost is separate from viability; economics are provisional and no
profitability claim is made.

Two-year termination, harness faults and realized economics are **not verified**;
they require a runtime probe that was not authorized.
