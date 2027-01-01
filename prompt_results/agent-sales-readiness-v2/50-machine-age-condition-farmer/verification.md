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

## Post-fix verification (2026-12-31)

All commands run from the repository root. Only targeted checks were run.

| # | Command | Result |
|---|---|---|
| 1 | `bun prompt_results/agent-sales-readiness-v2/50-machine-age-condition-farmer/probes/probe-age-condition.seed1.ts` | PASS — `ORIENTATION` rows now include condition/engineHours/fullConditionValueCents/estimatedAgeYears/saleQuoteCents; `SELL_FORGED` `OK` + `ignoredArgs:['priceCents']` + gross 450,000; `DEALER_REPAIR` `costCents 181731 == valueGainCents 181731`, `netNavCents 0`, `navDelta 0`; `AGE_PROXY` opening stamp true |
| 2 | `bun prompt_results/agent-sales-readiness-v2/50-machine-age-condition-farmer/probes/probe-season-age.seed1.ts` | PASS — `ORIENTATION_INPUTS` exposes the new row keys; `REPAIR_NAV` `netNavCents 0`, `navDelta 0`; `SLEEP_5_DAYS` OK (5 simulated days, 13,838 ms); `CALENDAR_AGE` year0 age 4 → year4 age 8, quote 825,000 → 0, auction aging 0.2 → 0.4 |
| 3 | `bun test tests/unit/agent-sales-readiness-v2-machine-age-condition.test.ts` | PASS — 6/6 (dealer repair NAV-neutral; yard repair NAV ≤ 0; observation fields; acquisition stamps; calendar age vs hours proxy; status/observation clock parity) |
| 4 | `bun test tests/unit/engine/used-equipment-sale-v2.test.ts tests/unit/engine/enh-repair-quote-authority.test.ts` | PASS — 8/8 |
| 5 | `bun test tests/unit/machinery-auction-readiness.test.ts tests/unit/engine/p0-machinery-integrity.test.ts` | PASS — 14/14 |
| 6 | `bun test tests/unit/anti-mint.test.ts` | PASS — 1/1 |
| 7 | `bun test tests/unit/engine/enh-slice-13b.test.ts` | PASS — 12/12 |
| 8 | `bunx biome check src/farmbench/engine/machinery.ts src/farmbench/engine/observe.ts src/farmbench/tools/registry/machinery.ts src/farmbench/engine/observe-views.ts src/farmbench/tools/registry/machinery-repair.ts tests/unit/agent-sales-readiness-v2-machine-age-condition.test.ts` | PASS — no errors (pre-existing warnings only) |
| 9 | `bunx tsc --noEmit -p tsconfig.scoped.json` | PASS — no diagnostics (includes `observe.ts`) |

Notes:

- Full 365-day season remains Blocked: a 5-day `end_phase` advanced in 13.8 s
  (~2.8 s/day), so 365 days is ≈17 min, beyond the compute budget; no
  fast-forward path exists. Day-1 settlement, calendar-year age drift and a
  bounded 5-day live advance are evidenced.
- The new probe output is stored at
  `probes/probe-season-age.seed1.out`; the original probe file/out were left
  unmodified.
