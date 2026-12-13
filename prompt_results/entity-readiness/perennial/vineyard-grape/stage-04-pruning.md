# Stage 04 - Dormant pruning and annual work

Verdict: **Fully functional**. The wrap-aware dormant window, once-per-season guard, paid posting and unpruned x0.85 harvest penalty all exist and are consequential. One Low (L-06) on frost re-stamping.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `prune_perennial_block` (`registry/perennial-blocks.ts:241`), order 146.7 (`:239`), phase `M/A/E`; generated schema exposes `field_id` only via shared vocabulary (H-01). |
| Reachable | pass | No prerequisite; needs a block and a day in 345-60 (`perennial-blocks.ts:520-527`). |
| Executed | pass | Season id (`:528-536`), repeat guard (`:534-536`), cash (`:537-543`), patch (`:546-563`). |
| Effective | pass | Unpruned season multiplies quality by 0.85 (`:1481-1487`), consumed by harvest (`:1010-1022`). |
| Observable | pass | `perennial:prune:<fieldId>` alert with window, next opening and enabling tool (`:1679-1702`); block view last prune/next tool (`:1579`, `:1583-1596`). |
| Settled | pass | One labor/cash posting and one patch (`applyBlockWork`, `:623-632`). |
| Repeatable | pass | `lastPruneSeasonStartYear` survives the New Year wrap (`:367-396`, `:528-536`). |

## Trace

- Window: `inWindow(day, 345, 60)` (`perennial-blocks.ts:356-358`, `:525`; grape `:134-135`).
- Season: `careSeasonStartYear` (`:367-375`); `lastPruneSeasonStartYear` (`:378-396`); persisted at `:553-561`.
- Cost: `max(1, round(acres * 28,000))` (`:142`, `:537-540`); `INSUFFICIENT_FUNDS` (`:541-543`).
- Ledger: `applyBlockWork` (`:613-646`), labor debit/cash credit (`:625-632`).
- Penalty: `perennialBlockFactor` (`:1481-1487`).
- Frost recovery: `:557-560`; suppression at `:745` (L-06).
- Owner hours: 2 (`registry/perennial-blocks.ts:31-33`, gate `:42-64`, charge `:67-87`).
- Alert: `:1679-1702`.

## Findings

- **L-06** (Low): prune suppresses later frost re-stamping for the rest of the crop year. See `findings-and-fixes.md#L-06`.

## Not verified

- Runtime path: **runtime not re-probed**.
