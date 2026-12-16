# Stage 5 - Haul and compost (haul/sell, pile, turn, apply)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_manure {haul, sell, pile, turn, apply}`. |
| Reachable | pass | Requires stored manure and (for haul) a truck/capacity. |
| Executed | pass | `src/farmbench/engine/manure-storage.ts#haulManure` draws down storage at freight-derived rates; `#buildCompostPile`/`#turnCompost` cure feedstocks; `#applyFinishedCompost` routes through `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` (resolved MF-07). |
| Effective | pass | Export economics derive from freight; compost must be cured before application; finished compost writes soil amendment N/P/K through the soil path. |
| Observable / recoverable | pass | Uncured apply is refused with the curing state; haul without stock is refused. |
| Settled / durable | pass | Windrow feedstock reconciles with storage mass; collection caps enforced. |
| Repeatable / economical | pass | Multiple piles per season. |

## Trace

- Tool: `manage_manure`.
- Engine: `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `applySoilAmendment`.
- Night caller: windrow curing.
- Persisted state: windrows, storage levels.
- Observation/alert: manure alerts.
- Ledger/NAV: haul revenue, amendment value.
- Exact symbols as above.

## Notes

No defect found. `sell_bulk_lot` is not a substitute for facility inventory; the facility path is the one traced.
