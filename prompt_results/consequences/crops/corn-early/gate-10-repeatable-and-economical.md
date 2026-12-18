# Gate 10 — Repeatable and economical (corn_early)

Verdict: **Partial** (source-derived; runtime not re-probed).

Run identity: seed 1, ruleset standard, observability full, livestock detail herd,
perturbation baseline, difficulty standard, stance pragmatist, 365-day horizon;
730-day horizon for the second season.

## Trace tuple

| Required field | Evidence |
|---|---|
| Public tool/action and schema | Same tools in year 2; `end_day`/`wake_in_days` advance (`clock.ts#clockToolEntries`). |
| Registration and availability predicate | `registry.ts#availableToolsForState`; state-dependent gates (machinery, cash) re-evaluate. |
| Handler | Same handlers; year-indexed fields (`fieldHistory`, `priorCropHistory`, `plowRequiredSinceYearIndex`). |
| Engine mutation | Year rollover `advancePhase`; field history append/merge; seedbank advance. |
| Scheduler/Night caller | `runScheduler`; `finance-system.ts`; `market-system.ts`. |
| Persisted state | Four-season field history, seedbank, lot condition, debts, stands. |
| Observation/alert | Year-boundary markers (only pumpkin/dry bean), deadlines, notices. |
| Recovery action | Terminate/replant/harvest the carried stand. |
| Buyer/disposal gate | Unchanged. |
| Ledger/NAV settlement | `computeNav()`; `scoreFarmRun`; terminal settlement. |
| Exact source symbol | `advancePhase`, `ROTATION_INTERVAL_YEARS`, `refinedRotationQualityFactor`, `continuousCornFactorForHistory`, `HARVEST_SUMMARY_RETENTION_YEARS`. |
| Evidence class | source-verified. |

## Guard paths that fail safely (source-verified)

| Guard | Behaviour |
|---|---|
| `BIN_FULL` | Harvest requeues the order with the stand intact and a notice naming `sell_grain`/`build_structure` (`crop-completion-harvest.ts` lines 680–737). |
| Insufficient cash | `INSUFFICIENT_FUNDS` with `borrow_operating_line`; no mutation. |
| Cold seedbed | Warns; refuses only at zero predicted germination (`COLD_SEEDBED_ZERO_YIELD`). |
| Past final planting | Warns at booking; prices 0.7 fitness on the whole-field path (not the zoned path — F3). |
| Pledged lot | `SALE_REQUIRES_LIEN_RELEASE` before any cash moves. |
| Blacklisted buyer | `BUYER_SUSPENDED` before any quote. |
| Full bin / deferred elevator | `DELIVERY_DEFERRED`; no partial posting. |
| Settlement reconciliation | `SETTLEMENT_RECONCILIATION_FAILED` returns the unchanged state. |

## Second-season behaviour

- The crop stand and field history persist across the boundary; the four-season
  history bound means rotation pressure from the hybrid eventually ages out.
- A continuous-corn sequence counts `corn` and `corn_early` together when the
  whole-field harvest prices the penalty (`yield.ts#consecutiveCornSeasons`), but
  not on the zoned harvest path (F8), and not in `rotationPathogenPressure` (F9).
- An unharvested hybrid blocks replanting the field and keeps a growing-crop NAV
  mark with no marker or alert (F7).
- No harness fault is claimed: runtime termination was **not** re-probed. The
  source shows the clock and horizon guards (`clampSleepToHorizon`) but only a
  probe could prove a clean second-season termination.

## Economic result

- Yield ceiling 195 vs corn 220 = 88.6% of the full-season ceiling
  (arithmetic, source-derived). The 95RM SKU multiplies by 0.96 → 187.2 bu/ac.
- Seed premium is −4% (`varieties.json`), worth far less than the ~11% ceiling
  gap; the compensation must come from earlier harvest, lower drying and frost
  escape.
- The escape is real in thermal terms (1,250 or 1,150 GDD vs 1,425), but the
  hardiness inversion (F1) and missing zoned drydown (F5) can cancel it.
- Support cost is not part of the score: NAV/profit come from `scoreFarmRun`, so
  the economic result is judged on farm value alone.

Verdict: **Partial**. The trade-off is priced and repeatable in structure, but
the economic case for the hybrid is not demonstrated by source alone; only a
probe would settle it, and none was authorized.
