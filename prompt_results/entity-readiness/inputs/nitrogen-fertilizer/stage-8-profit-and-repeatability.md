# Stage 8 — Profit, invariants and repeatability (`fertilizer-n`)

Persona: seed `1` (declared), `realism_v1`, canonical `standard` opening,
365-day horizon. Runtime behavior **not re-probed** (no dispatcher probe
authorized). Claims are **source-verified** or explicitly labeled.

**Stage result: not verifiable** (technical support is source-live; economics
are not established).

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| E Exposed | pass | Purchase/application/read tools are registered; see stages 1-7 | source-verified |
| R Reachable | pass | All prerequisites (cash, inventory, phase) have live enabling paths | source-verified |
| X Executed | pass | Work orders complete through scheduler → `applyCropWorkOrderCompletion`; `runTick` drives systems | source-verified |
| F Effective | pass | N changes soil, sufficiency, yield/quality and harvest export | source-verified |
| O Observable | pass | N pools, applications, quotes and warnings are observable | source-verified |
| S Settled | pass | `postLedgerEntry` balanced/onceKey; `assertStateInvariants` each tick; `scoreFarmRun` includes inventory/cash and NAV buckets | source-verified |
| P Repeatable | **not verifiable** | Source state persistence guards exist, but no fixed-seed 365-day N-rate loop was executed; no N-rate counterfactual/entity-profitability evidence | not probed / source-only |

## Reconciliation (source-derived, not measured)

- **Cost side:** `placeInputOrder` prices `fertilizer-n` from the catalog row
  (55c/lb) with state-derived index/shock/standing/bulk adjustments and posts
  `costCents` once to `prepaid_expenses`/`cash`
  (`input-market.ts#placeInputOrder`:662-933). Application consumes the lot and
  posts `fertilizer`/`inventory` at book value
  (`crop-operations.ts#applyFertilizerWorkOrder`:592-611). Caller price keys are
  echoed in `ignoredArgs`, never used as cost.
- **Benefit side:** delivered N enters `soil.nitrogenKgHa`
  (`fertilizer.ts#fertilizerNutrientApplication` :79), is drawn by
  `applyCropNutrientUptake` (crop-nutrients.ts:189-319), folds into
  `nutrientQuality` → daily quality product → biological yield, and is exported
  at harvest with corn removal 0.9 lb/bu (`nutrient-demand.ts:298`) against the
  148 lb/ac reference (`corn.json:103`).
- **Durability:** `runTick` (tick.ts:83-119) runs systems in canonical order,
  checks summary invariants and `assertStateInvariants` (invariants.ts:127-186:
  `assertFinance`, `assertLedger`, `assertNonNegative`, `assertWorkOrders`).
  `scoreFarmRun` (scoring.ts:1291) scores opening vs terminal on both NAV bases;
  inventory is summed at scoring.ts:771 and soil-quality buckets at
  `environmentalQualityBreakdown`.
- **Second season / boundary:** delivery `dueYearIndex` rollover
  (`input-market.ts:883-906`), amendment/perennial duration stamps and
  harvest-summary four-year retention (invariants `assertHarvestSummaryState`)
  are source-live; a second `fertilizer-n` cycle would use the same work-order
  idioms. No second-season run was executed.

## Separate results

- **Technical support:** source-live end to end, with defects F-N-1 through
  F-N-4 and F-N-6 noted in [findings-and-fixes.md](findings-and-fixes.md).
- **Economic viability:** **not established.** No fixed-seed N-rate
  counterfactual or profitability floor was executed or committed for this
  entity. The prompt explicitly forbids treating generic reference
  profitability or a single seed as entity proof; a source-only audit cannot
  claim runtime success. `lat.md/scoring.md` reports the committed reference
  artifact on seed 3 (all three reference attempts `profitable:false`), which is
  a **committed-artifact**, not evidence for `fertilizer-n` economics.

## Complete trace

- Public tool/action + schema, registration, handler, engine mutation,
  scheduler/Night, persisted state/invariants, observation, ledger/NAV: chained
  through stages 1-7; canonical anchors
  `engine/tick.ts#runTick`, `engine/ledger.ts#postLedgerEntry`,
  `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants`.
- **Exact source symbols:** as tabled plus `engine/scoring.ts#computeNav`,
  `#forcedLiquidationNav`, `#environmentalQualityBreakdown`;
  `season/attempt.ts#terminalSettlementPosting` (forced basis only).

## What a verification run would need (not performed)

- Fixed seed `1`, `realism_v1`, canonical opening, 365-day horizon; order one
  `fertilizer-n` lot, apply at a correct rate/stage, read soil N and harvest
  delta, then repeat in a second year and assert invariants.
- A careful-vs-control N-rate lens (0 vs MRTN band) measuring NAV/cash delta on
  a profitable seed, with a negative control showing zero-N yield below ceiling.
- None of this was run; no runtime-probed claims are made here.
