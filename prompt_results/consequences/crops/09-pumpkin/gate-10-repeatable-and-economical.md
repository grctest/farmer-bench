# Gate 10 - Repeatable and economical

Verdict: **Partially functional (source-derived).** A second pumpkin season has the necessary seams and guards, but repeatability and economics are not runtime-verified here.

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
| Buyer/disposal gate | contract-strict sale |
| Ledger/NAV settlement | `scoreFarmRun` dual-basis NAV |
| Source symbols | `crop-quality.ts#ROTATION_INTERVAL_YEARS` (pumpkin 2); `timing-curves.ts#CONTRACT_SALE_STRICT_CROPS` |
| Evidence class | source-verified; economics are estimates |

## Cost / viability sketch

| Item | Authority | Value |
|---|---|---|
| Seed | catalog seed product + 3,500 seeds/lb | catalog |
| Hand harvest | `HAND_HARVEST_LABOUR.pumpkin` 3 crew / 8 h/ac / 12,000c/ac | engine |
| Hives | 1 hive/ac required, strong sensitivity | catalog/engine |
| Revenue ceiling | 25,000 lb/ac x 4c/lb = 100,000c/ac gross at full yield | catalog arithmetic |
| Sale gate | contract-strict: a forward contract is required for spot/direct |

Support cost is reported separately from viability; the economics are
provisional (`estimate`/`low`) and no profitability claim is made.

Two-year termination, harness faults and realized economics are **not verified**;
they require a runtime probe that was not authorized.
