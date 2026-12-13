# Gate 7 — Recoverable at real cost

**Gate verdict: PARTIAL.** Calibration, cleanout, rinsate, repair and lay-up are
reachable and bounded; residue has no outlet recovery; service is underpriced.

## Recovery comparison (source-verified)

| Recovery | Tool | Cost | Bounded effect | Once guard |
|---|---|---|---|---|
| Calibrate sprayer/tyres | `calibrate_equipment` | worker hours (owner unpriced) | clears one kind | stamp overwrite |
| Clean tank/boom | `manage_sprayer clean` | 4,000c | clears that machine's residue + its contamination map | none (repeatable) |
| Legal rinsate disposal | `manage_sprayer rinsate {legal:true}` | 1,500c | drains that machine's residue | per machine/day record id |
| Illegal rinsate | `manage_sprayer rinsate {legal:false}` | 1,500c + 25,000c if detected (25%) | leaves residue | per machine/day |
| Pollinator notice | `manage_sprayer notify` | 0 | 30-day active notice | list append |
| Pesticide storage | `manage_sprayer inventory` | product price or 1,200c/L | expiry-tracked efficacy | record cap |
| Repair | `repair_machine` | `machineRepairQuote` | caller gain, capped | `repairLedgerOnceKey` |
| Lay-up/winterize | `lay_up_machine` / Night | 8,500c | drains residue, `sprayerLayUp` | year stamps (Night re-charges after draw-out) |
| Service | `schedule_maintenance` | `2% value + 12,000c` | **100 − condition**, clears downtime | clock reset |

## Bypass check

- **Shared F1:** service restores full condition and clears downtime cheaply.
- **P3-04:** an unclean override rewrites the residue record; the changeover
  evidence is not preserved and the contamination roll only hits 45%.
- **P3-01:** a residue that should refuse a sale cannot, so there is no paid
  recovery needed at the outlet.
- Cleaning one sprayer cannot erase another's contamination
  (`contaminationFactor` per machine; `cleanSprayer` recomputes the field
  maximum from the remaining machines).
- Rinsate disposal is idempotent per machine/day (`rinsateRecordIdFor`).

## Evidence

Source-verified. Cash amounts are integer cents.
