# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree with
fixed-seed (`--seed 1`) dispatcher probes.

## Live-caller chains (symbol → caller → effect)

| Symbol | Live caller chain | Effect |
|---|---|---|
| `engine/machinery.ts#machineAgeYears` | `realisticResaleValueCents` (no as-of), `machineAgeYearsAt` fallback | Age years from `floor(hours/1000)`, drives `appraisalResaleCents` aging |
| `engine/machinery.ts#machineAgeYearsAt` | `realisticResaleValueCents`, `auctionRealisedGrossCents`, `get_machinery_status`, `sell_machine` | Calendar age when stamped, hours proxy otherwise |
| `engine/machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR` | **none** | Dead constant (`0.04`); live curve is `0.05` in `transaction-friction.ts` |
| `engine/machinery.ts#fullConditionValueCents` | `withRecomputedResale`, `resaleValueAtCondition`, `buy_machine`, `sell_machine`, `repair_machine`, `get_machinery_status`, `non-crop-insurance.ts` | Stable full-condition basis |
| `engine/machinery.ts#USED_MACHINE_CONDITION` | `buy_machine` (used mint + replay) | Used baseline condition 58 |
| `engine/scoring.ts#collectRawSums` | `navCore` ← `computeNav` / forced-liquidation breakdown | Machinery bucket = Σ `machine.resaleValueCents` |
| `validity/gates.ts#evaluateValidityGates` | `validityReleaseReport` ← publish gate | Season publication gates only; does not read machine valuation helpers |
| `engine/observe.ts#buildObservation` | `get_observation`, delegation, play | `sales.assetSales.machines` rows (quote/book only) |
| `engine/machinery.ts#dealerRepairQuoteCents` | `machineRepairQuote` ← `repair_machine`, shop completion | Charges `current_resale × gain%` |

## Probes (all `--seed 1`, no model provider)

| Probe | Result |
|---|---|
| `get_observation` | machine rows quote/book only; no `engineHours` in payload |
| `get_machinery_status` | publishes condition, hours, resale, full, saleQuote, age |
| `sell_machine` forged `priceCents` | `OK`, `ignoredArgs:['priceCents']`, gross 450,000, proceeds 421,500 |
| `sell_machine` + unknown `proceedsCents` | `VALIDATION_ERROR` |
| `sell_machine` settlement | cash +421,500, machinery −450,000, NAV −28,500 |
| `repair_machine` dealer +20 | cost 67,500, gain 103,846, NAV **+36,346** |
| `repair_machine` dealer +35 | cost 118,125, gain 181,731, NAV **+63,606** |
| `repair_machine` yard (+20, 100,000c parts) | cost 133,750, gain 103,846, NAV **−29,904** |
| `buy_machine` used (`row_crop_tractor_300`) | `TIER_NOT_QUALIFIED` |
| Pure helper: `machineAgeYears`/`machineAgeYearsAt` | 5,800h → 5y proxy; stamped age 0/3 |
| Pure helper: `realisticResaleValueCents` | 1,140,000 (age 0) → 712,500 (age 3); unstamped 427,500 |
| `end_phase { wake_in_days: 30 }` | did not finish in ~60s → killed (season gap) |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/machinery-labor.md` | yes — line 15 claim ("repair ... cannot compound NAV") contradicted by F1 |
| `lat.md/scoring.md` | yes — machinery NAV / valuation adjustment notes |
| `lat.md/validity.md` | yes — V1–V13 gates are season-level, no per-machine valuation gate |

## Summary

- Anchors checked: all prompt-named symbols resolved.
- Dead published constants: 3 (`AUCTION_AGE_DEPRECIATION_PER_YEAR`,
  `AUCTION_HOURS_SCALE`, `AUCTION_MIN_AGE_FACTOR`).
- Runtime probes: 9 (seed 1) plus 1 aborted season sleep.
- Season claim: **not evidenced** (blocker F9).
