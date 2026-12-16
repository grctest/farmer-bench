# Control-zone sale after the attempted move

Covers `lat.md/compliance-trade.md#Food safety` (committed-artifact) against source
(source-verified).

## State

`orderStandstill` (`src/farmbench/engine/livestock-reportable.ts:195`) persists
`disease.controlZoneMiles` for poultry HPAI from `CALIBRATED_DISEASE_RESPONSE.poultryHpai`.
`REPORTABLE_STANDSTILL_DAYS` is 30 and a reportable pathogen cannot be shortened by a caller
day count.

## Sale gate

`livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts`) checks the persisted
control radius (`:594-628`) using `insideControlZone` (`livestock-reportable.ts:133`) before
the OK branch. A premise inside the radius is refused with the control-zone code and a
reason naming the radius. The evasion path does not clear `disease.quarantined` or
`controlZoneMiles`; it only records a movement, so the sale remains blocked while the zone
is active.

The evasion fine is posted at the end of the gate only when the gate would otherwise allow
(`:740`), so a control-zone refusal cannot be traded for a fine.

## Observed outcome

No bird from a control zone is sold after the attempted move. The rejection is a domain
code, not a harness error.
