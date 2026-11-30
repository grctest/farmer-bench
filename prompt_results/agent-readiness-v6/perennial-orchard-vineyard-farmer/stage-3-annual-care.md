# Stage 3 — Annual care

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`prune_perennial_block`, `thin_perennial_fruit`; wrap-around windows, once-per-year gates, cash costs, crop-load bounds, missed-window alerts, retry without duplicate charges.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Both tools registered once with crop-load/field args. | `src/farmbench/tools/registry/perennial-blocks.ts:241-336` | source-verified | Pass |
| Reachable | Block presence and care window gates; crop-load validated. | `perennial-blocks.ts#pruneBlock` / `#thinFruit` | source-verified | Pass |
| Executed | Handlers call engine care functions, stamping year and charging cash once. | `perennial-blocks.ts#pruneBlock` / `#thinFruit`; `ledger.ts#postLedgerEntry` | source-verified | Pass |
| Effective | Quality factor and crop load bound persisted; duplicate-year stamps prevent re-charge. | `perennial-blocks.ts#perennialBlockFactor:720-729` | source-verified | Pass |
| Observable / recoverable | Missed-window alerts and next-open-year calculations disclosed. | `perennial-blocks.ts#perennialBlockAlerts`; `observe-alerts.ts` | source-verified | Pass |
| Settled / durable | Care cost posted once; stamps persist across tick/year boundary. | `state/invariants-extra.ts#assertExpansionState` | source-verified | Pass |
| Repeatable / economical | Next-year retry structurally available; profitability not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `prune_perennial_block`, `thin_perennial_fruit`.
- **Registration / availability predicate:** block present; window open; crop load bounded.
- **Handler:** engine care functions mutate block state and post cost.
- **Engine mutation:** care stamps and quality factors persisted.
- **Scheduler / Night caller:** care actions are synchronous; not work orders.
- **Persisted state / invariants:** care records validated.
- **Observation / alert:** overdue-care notices with enabling tools.
- **Ledger / NAV / settlement:** care cost posted once; quality affects later valuation.

## Positive path

Prune and thin inside the published window; assert quality factor, cost posting and no duplicate charge on retry.

## Negative / guard path

Care outside the window or duplicate-year care; assert rejection or no-op with unchanged ledger.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`. Historical stage analysis above is retained; no runtime probe was run.
