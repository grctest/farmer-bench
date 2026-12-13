# Gate 10 - Repeatable and economical

Verdict: **Partially functional (source-derived).** A second canola season on the two-year rotation has the required seams and guards, but repeatability and economics are not runtime-verified here.

Audit identity: seed 1, standard ruleset, 730-day reasoning, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `manage_storage`, `sell_spot` over two seasons |
| Registration and availability predicate | standard |
| Handler | `crop-completion.ts#applyPlantCompletion`; `crop-completion-harvest.ts#applyHarvestCompletion` |
| Engine mutation | new stand each year; four-season history roll |
| Scheduler/Night caller | `clock.ts#advancePhase`; `market-system.ts` |
| Persisted state | `fieldHistory`, seedbank, lots, ledger |
| Observation/alert | rotation hints; planting window |
| Recovery action | rotation choice |
| Buyer/disposal gate | contract fallback 0.8 |
| Ledger/NAV settlement | `scoreFarmRun` dual-basis NAV |
| Source symbols | `crop-quality.ts#ROTATION_INTERVAL_YEARS` (canola 2); `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS`, `#CONTRACT_FALLBACK_FACTOR` |
| Evidence class | source-verified; economics are estimates |

## Cost / viability sketch

| Item | Authority | Value |
|---|---|---|
| Seed | `seed-canola` catalog product + 110,000 seeds/lb | catalog |
| Nitrogen reference | 80 lb/ac (`canola.json`) with **no legume credit** | catalog |
| Hives | apiary establish + pollination contract | catalog/engine |
| Revenue ceiling | 60 bu/ac x 1,050c/bu = 63,000c/ac gross at full yield | catalog arithmetic |
| Rotation | canola interval 2; no shared host group found | catalog/engine |

Support cost (seed, N, hives, fuel, drying) is reported separately from
viability; the economics are provisional (`estimate`/`low` provenance) and this
audit makes no profitability claim.

## Guards

- A second contract for the same programme returns the existing one.
- Contract list is capped.
- A failed stand blocks a new plant unless the order is a replant.

Two-year termination, harness faults and realized economics are **not verified**;
they require a runtime probe that was not authorized.
