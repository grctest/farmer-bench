# Gate 7 — Recoverable at real cost

**Gate verdict: PARTIAL.** Reconfigure, repair, shop, custom harvest and drying are reachable; the tank-full recovery is inert at baseline, the rock trap has no mitigation, and service is underpriced.

## Recovery comparison (source-verified)

| Recovery | Tool | Cost | Bounded effect | Once guard |
|---|---|---|---|---|
| Correct header/settings | `configure_machine` | switch hours (0.5/1 h) + operator pay; option price | stamps header/settings | none needed |
| Calibrate combine/tyres | `calibrate_equipment` | worker hours | clears one kind | stamp overwrite |
| Repair combine/header | `repair_machine` | `machineRepairQuote` | caller gain, capped | `repairLedgerOnceKey` |
| Shop job | `manage_shop` | parts + bay hours | real repair on completion | job record |
| Routine service | `schedule_maintenance` / Night | `2% value + 12,000c` | **100 − condition**, clears downtime | clock reset |
| Unload grain | `unload_grain` | none | moves up to the tank counter into a bin | lot split lineage |
| Dry grain | dryer tools | fuel + fee | reduces moisture | per lot |
| Dispose/sell | market paths | grade-based | removes lot | once |
| Custom harvest | `hire_contractor` | pool rate | parallel capacity | booking window |
| Rock trap | **no action** | n/a | cannot be engaged | n/a |
| Grain-path cleanout | **no action** | n/a | cannot be recorded | n/a |

## Bypass check

- **Shared F1:** service is cheaper than proportional repair and clears downtime.
- **P4-02:** a player cannot unload more than the tank counter, even though the lot holds more; the excess is stranded in inventory rather than recovered through the documented path.
- **P4-01:** for the opening combine, `unload_grain` refuses outright, so the only way grain leaves is direct sale/haul of the onboard lot.
- Combine loss is stamped `combineLossApplied` on the lot and cannot be re-applied by the machinery tick (`hasCombineLossApplied`), so no double loss.
- Repair can't double-heal (once-key).

## Evidence

Source-verified; integer cents.
