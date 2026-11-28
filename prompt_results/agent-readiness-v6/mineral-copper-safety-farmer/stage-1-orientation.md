# Stage 1 — Orientation (Fully functional)

`assess_mineral_status`, `get_herd_status`, `get_welfare_report` and `track_condition` disclose inventory, daily need, cover, deficiency flags, BCS trend and copper band.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `assess_mineral_status`, `track_condition` (`w3ReadToolEntries`), `get_herd_status`, `get_welfare_report` |
| Observable | Pass | source-verified | `mineralStatus`/`mineralBalanceReport` (`livestock-nutrition.ts`), `bcsTrend` (`livestock-depth.ts`), `get_herd_status` minerals/`bcsTrend` (`foundation.ts:323,342`) |

## Trace

Read tools expose deficiency flags, inventory cover and BCS trend without asserting a diagnosis the engine cannot make. `assess_copper_risk` is a separate read-only tool (stage 4). No orientation gap found.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Mineral/BCS observable | source-verified | `foundation.ts:323,342`, `livestock-nutrition.ts#mineralStatus` |

No open finding. No runtime probe.
