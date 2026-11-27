# README — Overhead-reserve-capacity farmer (reserve-bounded dispatch)

## Lens
Per-phase overhead reserve, crew-hour slots and truck-slot bounds really constrain dispatch and are reported to the agent.

## Persona
AI agent calling `get_action_capacity` each phase, comparing reported crew/truck slots against reserve-adjusted `schedulableCrewSlots`/`availableCrewHours`, and placing orders until the reserve binds, including deliberate over-hire/over-order.

## Deliverables index
- `01-orientation.md` — crew/truck/reserve visibility
- `02-capacity-report.md` — get_action_capacity matches bindable slots
- `03-reserve-derivation.md` — reserve deducted per phase
- `04-crew-hour-slots.md` — availableCrewHours bounds slots
- `05-schedulable-slots.md` — schedulableCrewSlots truck/machine cap
- `06-defaults.md` — DEFAULT_CAPACITY_RESOURCES overridden
- `07-overload-probe.md` — queue instead of over-bind
- `08-evidence-and-settlement.md` — fixed-seed evidence
- `findings-and-fixes.md` — severity-ranked findings

## Bottom line
Reserve and crew-hour math is live and probed (crewHours 6 vs availableCrewHours 5.66 at reserve 1.36). `schedulableCrewSlots` is a published helper with no live caller and no truck/machine parameter; `get_action_capacity` reports an unreserved headline `crewHours` and no bound/schedulable truck slots.

## Evidence conventions
- **Source-verified** = read directly from `src/` or `lat.md/` at audit time; every claim cites `path:symbol` plus its live-caller chain.
- **Runtime-probed** = an actual command was executed for this audit (listed in `08-evidence-and-settlement.md` and `findings-and-fixes.md`).
- **Not probed** = no runtime command was run for that claim; do not treat it as empirically confirmed.
- A published helper with no in-repo caller, an advisory-only notice, or a metric that cannot change a decision is recorded as a finding, not a pass.
