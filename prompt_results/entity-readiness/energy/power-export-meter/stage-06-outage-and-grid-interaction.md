# Stage 6 — Outage and grid interaction

## Stage question

Do `reportGridOutage`, `powerAvailable`, `advancePowerNight` and `stormOutageDays` change whether export is possible during a storm, and can a grid-down meter mint export cash?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `report_grid_outage`, `get_power_status` registered; outage alerts exist. |
| Reachable | Pass | source-verified | Outages come from the event system and the background roll. |
| Executed | Pass | source-verified | `advancePowerNight` runs in the Night automation tick. |
| Effective | **Fail** | source-verified | Export settlement tests `powerAvailable`, which can be true while the grid is down. |
| Observable | Pass | source-verified | Outage alerts and `get_power_status` disclose the outage. |
| Settled & durable | Pass | source-verified | Outage countdown persists. |
| Repeatable | Pass | source-verified | Deterministic gating given the same state. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Export gate | `power-system.ts#settlePowerExport` line 624 | source-verified | Uses `powerAvailable`. |
| `powerAvailable` semantics | 215-224 | source-verified | True if `gridUp`, or generator usable and capacity ≥ installed load. |
| Storm outages set grid down | `#reportStormGridOutage` 443-453 → `#reportGridOutage` 227-306 | source-verified | `gridUp: false`. |
| Storm length bounded | `#stormOutageDays` 427-436 | source-verified | 1..4 days (× severity), capped at 30. |
| Night advance | `automation.ts`:797 calls `advancePowerNight` | source-verified | Burns fuel, decrements days. |
| Committed outage test | `tests/unit/energy-fixes-export.test.ts` F-03 (lines 72-93) | committed-artifact | Uses `generatorKw: 0`; asserts `powerAvailable` false. Does not cover a generator. |

## Trace

Storm event → `reportStormGridOutage` → `reportGridOutage(days, eventId)` → `power.gridUp = false`, `outageDaysRemaining = days` → Night `advancePowerNight` (fuel burn, countdown) → `settlePowerExport` → `powerAvailable`:
- no generator / insufficient capacity → false → `GRID_DOWN` (correct);
- usable automatic-transfer generator with fuel and enough kW → true → settlement proceeds (incorrect: the grid is down).

## Source-verified specifics and gaps

- PE-01 (High): a grid-down meter can post export cash when backup power is usable. The meter kWh are real, so it is not an unbounded mint, but it violates the explicit grid-down gate and the physical anti-islanding rule.
- The outage is observable (alert + status), so the agent can see it; the gate just fails to act on it.
