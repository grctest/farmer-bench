# Stage 04 - Dormant pruning and annual work

Verdict: **Fully functional**. The wrap-aware window, once-per-season guard, paid posting and unpruned x0.85 penalty exist and are consequential - for strawberry the prune directly changes the only in-run harvest. One Low (L-06) on frost re-stamping.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `prune_perennial_block` (`registry/perennial-blocks.ts:241`), order 146.7 (`:239`), `M/A/E`; generated schema exposes `field_id` only via shared vocabulary (H-01). |
| Reachable | pass | Needs a block and day 340-60 (`perennial-blocks.ts:520-527`). |
| Executed | pass | Season id (`:528-536`), repeat guard (`:534-536`), cash (`:537-543`), patch (`:546-563`). |
| Effective | pass | Unpruned season x0.85 (`:1481-1487`), consumed by harvest (`:1010-1022`); the prune cost is 12,000c/acre (`:195`). |
| Observable | pass | Prune alert (`:1679-1702`); view (`:1579`, `:1583-1596`). |
| Settled | pass | One labor/cash posting and patch (`:623-632`). |
| Repeatable | pass | `lastPruneSeasonStartYear` survives the wrap (`:367-396`, `:528-536`). |

## Trace

- Window: `inWindow(day, 340, 60)` (`:356-358`, `:525`; strawberry `:187-188`).
- Season: `careSeasonStartYear` (`:367-375`); `lastPruneSeasonStartYear` (`:378-396`); persisted `:553-561`.
- Cost: `max(1, round(acres * 12,000))` (`:195`, `:537-540`); `INSUFFICIENT_FUNDS` (`:541-543`).
- Ledger: `applyBlockWork` (`:613-646`).
- Penalty: `:1481-1487`.
- Frost recovery: `:557-560`; suppression `:745` (L-06).
- Owner hours: 2 (`registry/perennial-blocks.ts:31-33`).
- Alert: `:1679-1702`.

## Findings

- **L-06** (Low): prune suppresses later frost re-stamping for the rest of the crop year.

## Not verified

- Runtime path: **runtime not re-probed**.
