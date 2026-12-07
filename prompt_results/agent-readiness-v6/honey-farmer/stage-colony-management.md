# Stage 3 — Colony management

Tools: `manage_bees feed/water/treat/requeen/split/reposition`, `stand_upkeep`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | branches at `registry-livestock-bees.ts:209-216` |
| Reachable | PASS | Inventory/cash gated |
| Executed | PASS (source) | `updateColony` (`engine/bees.ts:418`); water cost `colonyWaterHaulCostCents` (`:150`) |
| Effective | PASS | `WATER_HAUL_CENTS_PER_L = 2` (`bees.ts:81`), `DROUGHT_DEARTH_SEVERITY = 0.6` (`:80`) |
| Observable | PASS | Mite/withdrawal state via guard |
| Settled/durable | PASS | Colony seam persisted; honey condemnation via forced treatment standing hit (`registry-livestock-bees-actions.ts:706`) |
| Repeatable/economical | PARTIAL | Winter loss and treatment ROI unproven |

## Trace
- Tool/schema: feed/water/treat/requeen/split/reposition.
- Registration/availability: `beesToolEntries`.
- Handler: `manageBees` action branches.
- Engine mutation: `updateColony`.
- Scheduler/Night caller: colony tick.
- Persisted state/invariants: apiary seam.
- Observation/alert: treatment guard; forced treatment applies 5-point standing hit (`registry-livestock-bees-actions.ts:689`).
- Ledger/NAV: water haul and treatment costs (`bees.ts:150`).
- Evidence class: source-verified.
