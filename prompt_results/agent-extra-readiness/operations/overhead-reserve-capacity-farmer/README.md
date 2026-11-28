# README — Overhead-reserve-capacity farmer (reserve-bounded dispatch)

## Lens
Per-phase overhead reserve, crew-hour slots and truck-slot bounds really constrain dispatch and are reported to the agent.

## Persona
AI agent calling `get_action_capacity` each phase, comparing reported crew/truck slots against the reserve-adjusted figures, and placing orders until the reserve binds, including deliberate over-hire/over-order. No live model provider was invoked.

## Deliverables index
- `01-orientation.md` — crew/truck/reserve visibility
- `02-capacity-report.md` — `get_action_capacity` vs bindable slots
- `03-reserve-derivation.md` — reserve deducted per phase
- `04-crew-hour-slots.md` — `availableCrewHours` bounds slots
- `05-schedulable-slots.md` — `schedulableCrewSlots` truck/machine cap
- `06-defaults.md` — `DEFAULT_CAPACITY_RESOURCES` overridden
- `07-overload-probe.md` — queue rather than over-bind
- `08-evidence-and-settlement.md` — probes and settlement
- `findings-and-fixes.md` — severity-ranked findings

## Bottom line (re-verified against current source)
Reserve and crew-hour math is live and runtime-confirmed (crewHours 6 vs availableCrewHours 5.66 at reserve 1.36). **Now fixed / mitigated:** `get_action_capacity` now reports `overheadReserveHours`, `availableCrewHours` and `schedulableCrew`, so the stale "unreserved headline reported to the agent" finding is largely resolved. Remaining gaps: `schedulableCrewSlots` is still a published helper with no live caller and no truck/machine parameter; the capacity readout exposes `trucks` but no bound/schedulable truck slots.

## Evidence conventions
- **source-verified** = read directly from current `src/`/`lat.md/` this run with a live-caller chain.
- **runtime-probed** = a `--seed 1` probe executed this run; recorded in `08-evidence-and-settlement.md`.
- **committed-artifact** = committed docs/constants read this run.
