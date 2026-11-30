# Stage 7 — Profit and boundary

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days (one scored year). Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Partially functional / Not verifiable** (F17-01 High; economics not runtime-probed).

## Scope

Reconcile establishment/care/harvest/sale/exit costs and both NAV bases through day 365. Prove bearing-age impossibility arithmetically; do not claim dispatcher success or change the horizon.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All eight block tools registered. | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` | source-verified | Pass |
| Reachable | Domain activation from block presence; field occupancy validated. | `active-domains.ts#activeDomains`; `state/invariants-extra.ts#assertExpansionState` | source-verified | Pass |
| Executed | Handler→engine→ledger chains verified per stage. | `perennial-blocks.ts#establishBlock` / `#harvestBlock` / `#sellPerennialFruitLot` / `#removeBlock` | source-verified | Pass |
| Effective | Named crops cannot bear in-run: max age 1 < 3/4/5 (F17-01). | `perennial-blocks.ts:44,60,76,92,477` | source-verified (arithmetic) | Fail (F17-01) |
| Observable / recoverable | `paybackBeyondHorizon`/`noMonetizationPath` disclosures and payback alerts. | `registry/perennial-blocks.ts:461-497`; `observe-alerts.ts:898-906` | source-verified | Pass |
| Settled / durable | Structure bucket vs perennial stand value in NAV via `detailedNavSync`. | `crop-valuation.ts#perennialStandValueCents`; `scoring.ts#computeDetailedNav`; `state/nav.ts#detailedNavSync` | source-verified | Pass |
| Repeatable / economical | No fixed-seed 365-day run; named-crop monetization arithmetically impossible, strawberry path not run. | README.md | committed-artifact / source-verified | Not verifiable |

## Bearing-age arithmetic (source-verified)

`PERENNIAL_PROFILES` bearing ages: apple 4, grape 3, peach 3, cherry 5. `harvestBlock` requires `age >= bearingAgeYears`; the scored horizon is one year, so maximum in-run age is 1. Therefore `1 < 3/4/5` for all named crops — no saleable lot, cash or realized harvest. `strawberry` (bearing 1) is the only in-window monetizable profile. This proves an impossibility; it does not establish dispatcher behavior.

## Positive path (proposed, not executed)

Strawberry block: establish, prune/thin, harvest at age 1, sell, exit; assert positive fruit cash and both NAV bases.

## Negative / guard path (source-derived)

Apple/grape/peach/cherry at day 365 → `NOT_BEARING`, `paybackBeyondHorizon === true`.

## Findings touching this stage

- **F17-01 (High)** — source-verified arithmetic.

## Evidence caveat

Source-only at `b170effb`; no dispatcher run; terminal state/invariants/profitability **not runtime-probed**; horizon unchanged.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`. Historical stage analysis above is retained; no runtime probe was run.
