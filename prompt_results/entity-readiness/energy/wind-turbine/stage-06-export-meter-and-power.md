# Stage 6 — Export meter and power

## Stage question

Does the 50% export share from a wind settlement reach the state meter, and do the quote and settlement tools post the same metered truth once, caller-proof?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `sell_power_export` + alias `settle_power_export`, one entry each. |
| Reachable | Pass | source-verified | Needs a meter balance. |
| Executed | Pass | source-verified | Shared handler. |
| Effective | Pass | source-verified | Quote/settlement read the state meter. |
| Observable | Pass | source-verified | `get_power_status` quote and share. |
| Settled & durable | Pass | source-verified | Meter zeroed; totals and sequence stamped. |
| Repeatable | Pass | source-verified | Sequence guard. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| 50% export share | `#ENERGY_GRID_EXPORT_SHARE` line 284; line 820 | source-verified | Applies to wind too. |
| Meter credited on wind settlement | lines 907-909 | source-verified | Same path for both technologies. |
| Quote from state | `power-system.ts#powerExportQuoteCents` 575-595 | source-verified | Confirmed. |
| Once-only posting | `#settlePowerExport` 635-655, 666-708 | source-verified | Confirmed. |
| Caller price/kWh ignored | diversification.ts 107-109 | source-verified | Echoed in `ignoredArgs`. |
| Grid-down gate | `#settlePowerExport` line 624 | source-verified | **Gap:** uses `powerAvailable`, bypassed by a generator (EN-WIN-01). |

## Trace

`settle_energy_contracts` (wind) → `creditPowerExportMeter(exportKwh)` → `sell_power_export`/`settle_power_export` → lien block → `settlePowerExport` → `powerAvailable` gate → duplicate guard → cash post at 8¢ → meter reset → `get_power_status`.

## Source-verified specifics and gaps

- The export meter is financial state, not a site; `ENERGY_TECHNOLOGIES` has no `power export` technology.
- EN-WIN-01: with a usable generator, `powerAvailable` is true while `gridUp` is false, so a grid-down export can settle (shared with solar; per-entity evidence is the same `settlePowerExport` path that wind settlement feeds).
