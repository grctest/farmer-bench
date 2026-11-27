# Stage 1 — Orientation (partially functional)

Herd status, dairy status and observation expose lactation, components, SCC and tank temperature, but the several SCC thresholds are not disclosed as a single decision table.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_dairy` (`src/farmbench/tools/registry/animal-care.ts:1679`) with `action=get_dairy_status`; `get_herd_status` (`foundation.ts:112`); `get_observation` (`observe.ts:301`) |
| Reachable | Pass | source-verified | livestock domain, read-only actions |
| Executed | Pass | source-verified | `manage_dairy` get_dairy_status projects tank temperature, cooler capacity and dump share (animal-care.ts:1679) |
| Effective | Pass | source-verified | `herdWelfare` scores SCC at 200/400 (`livestock-welfare.ts:~150`) |
| Observable | Partial | source-verified | no unified threshold readout across diagnostic/sale/discount modules |
| Settled/durable | Pass | source-verified | SCC, tankTempC, withdrawal persisted on herd |
| Repeatable | Pass | source-verified | pure reads |

## Trace

`get_dairy_status` publishes "tank temperature, installed and required cooler capacity, graded dump share, bound machine" (`animal-care.ts:1679`). `get_herd_status` publishes lactation/care state via `careStatus`. Observation projects welfare including the SCC component.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Dairy status action exists | source-verified | `animal-care.ts:1679` |
| SCC is a welfare input | source-verified | `livestock-welfare.ts:~150` |

Finding: MC-03. No runtime probe.
