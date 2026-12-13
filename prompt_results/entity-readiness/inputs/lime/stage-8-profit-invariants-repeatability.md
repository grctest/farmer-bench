# Stage 8: Profit, invariants and repeatability

Entity `lime`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| At-most-once posting | Purchase (`src/farmbench/engine/input-market.ts:920-932`), delivery (`:1076-1092`), application (`src/farmbench/engine/crop-operations.ts:762-781`). | source-verified |
| No double count | Application consumes lot book value; partial lots keep the remainder (`src/farmbench/engine/crop-operations.ts:723-739`). | source-verified |
| Invariants | `assertStateInvariants` each tick; lime work-order data checked (`src/farmbench/engine/state/invariants.ts:924-935`); lime status enum checked (`src/farmbench/engine/state/invariants-foundation.ts:73`). | source-verified |
| NAV | `NavBreakdown` carries `inventory`, `prepaidExpenses`, `obligations`, `debt`, `total` (`src/farmbench/engine/scoring.ts:69-116`). | source-verified |
| Survives tick | `field.lime` and pH are persistent field state, re-read by agronomy and grading (`src/farmbench/engine/agronomy.ts:1971-1973`; `src/farmbench/engine/soil-grading.ts:533-558`). | source-verified |
| Second season | `appliedYearIndex`/`appliedDay` drive the staleness clock across years (`src/farmbench/engine/soil-grading.ts:443-505`). | source-verified |
| Economics | No committed lime-response calibration; the pH curve is provisional (`src/farmbench/engine/soil.ts:715-731`). | source-verified (absence) |

## Source-derived arithmetic

- One ton of lime costs 3,500 ¢ (`soil_amendment.json:8`). A 2 t/ac application on 40 acres costs 280,000 ¢ before multipliers.
- `applyLime` at 2 t/ac reaches a full shift toward 6.8; from pH 5.8 that is 6.8, moving `phQualityFactor` from 0.94 to 1.0 (soil.ts:737-744) - a small per-day quality gain that compounds over the stand's growth days.
- The stale-lime drag is only 3 % (soil-grading.ts:507-510), so within one season the freshness penalty is smaller than the pH gain; this is a bound, not a proven return.

## Trace

- Public tools: `order_input`, `apply_lime`, `get_nav_breakdown`.
- Settlement: `placeInputOrder`, `deliverDueInputOrders`, `applyLimeWorkOrder`.
- Scheduler/Night: scheduler completion (`src/farmbench/engine/scheduler/index.ts:2622-2628`); finance Night composer (`src/farmbench/engine/finance-system.ts#createFinanceSystem`).
- Persisted state/invariants: ledger, inventory, pH, `field.lime`.
- Observation/NAV: `computeNav` / `scoreFarmRun` (`src/farmbench/engine/scoring.ts`).

## Findings

- **L-6 (Medium):** economics not evidenced (provisional pH curve, no committed fixed-seed lime-response reconciliation).

## Stage verdict

**Partial.** Technical durability and accounting are supported; **economic viability is not evidenced**. No fixed-seed 365-day run was executed, so terminal-state reachability is reasoned from source, not probed.
