# Stage 5 - Mitigation

Lens: do cooling actions mutate tank state, and can a paid mitigation end a
cooler failure?

## What works (source-verified)

- `manage_dairy` (M/A/E) offers real, persisted mitigations
  (`src/farmbench/tools/registry/animal-care.ts` lines 1919-2361):
  - `bind_tank` binds a delivered, serviceable `bulk_tank` machine as the
    herd cooler and 2,000 L volume gate (lines 1965-2008);
  - `cool_tank` pays 900 cents and sets `tankTempC` to the 3 C target
    (lines 2010-2042);
  - `service_cooler` pays 4,500 cents and writes a cooler capacity sized to
    the day's ambient heat (lines 2044-2088);
  - `treat_mastitis`, `clean_spill` and `repair_fire` are paid state changes
    with once-per-phase keys (lines 2089-2300).
- The bound tank's condition and thermostat calibration feed capacity
  (`dairy-operations.ts#bulkTankCoolerCapacityCPerTick` lines 598-614), and
  `calibrate_equipment kind=thermostat` is a real repair path.
- `set_labour_reserve` and `resolve_night_emergency` exist to fund and resolve
  Night emergencies (`src/farmbench/tools/registry/labor.ts` lines 1521-1849).

## Gaps for an agent

- **No action can end an active `cooler_failure` event.** The event is a
  two-tick catalog hazard (`src/farmbench/catalog/data/events/events.json`
  lines 113-120) read by `isEventActive` (`events.ts` lines 457-468); nothing
  removes or shortens it, and none of the `manage_dairy` actions touch
  `state.events`. `service_cooler` during the event is wasted money because
  `nextTankTempC` disables removal entirely while the event is active
  (`dairy-operations.ts` lines 235-242). The readouts also ignore the event:
  `coolerWorking`/`holdsTarget` come from the cooler seam
  (`observe-views.ts` line 4254; `foundation.ts` line 672;
  `animal-care.ts` lines 1961-1964, 2312), which the event does not change.
- **The on-call reserve settles nothing.** `resolvePersistedNightEmergencies`
  (`src/farmbench/engine/labor-system.ts` lines 464-517) runs at Night,
  decrements `labourReserve.bondCents` when it judges the emergency covered
  and posts a notice - but no wage ledger entry - while an uncovered emergency
  applies no product loss at all. The bond is not escrowed when set
  (`labor.ts` lines 1569-1576 only records it against cash), so it can be
  spent elsewhere and still "cover".
- **The manual emergency tool is worse than nothing.** See H1.
- `cool_tank` has no precondition: it charges 900 cents even when the tank is
  already at target and does not restore the cooler seam.
- All cold-chain actions are M/A/E only; Night, when the tank settles its
  dump, has no interactive rounds (`lat.md/simulation.md#Phase clock`), so the
  agent can only pre-position in the Evening.

## Fix

Let a completed cooler service (or `cool_tank`) clear or downgrade the
`cooler_failure` event and publish that in the dairy readouts; make the Night
reserve post its overtime wage and apply the real product loss through the tank
authority; escrow the bond at set time.

## Verdict

**Partially functional**: the paid tank state changes are real, but the
failure event is un-clearable and the reserve is a notice.
