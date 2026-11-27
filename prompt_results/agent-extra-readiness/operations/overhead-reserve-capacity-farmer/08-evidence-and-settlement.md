# 11 — Evidence and settlement

## Question
Does a fixed `--seed 1` season produce observable evidence that this slice holds, or is it cosmetic?

## Persona framing
AI agent calling `get_action_capacity` each phase, comparing reported crew/truck slots against reserve-adjusted `schedulableCrewSlots`/`availableCrewHours`, and placing orders until the reserve binds, including deliberate over-hire/over-order.

## Probes actually executed
- Executed `--seed 1` `get_action_capacity` probe (see 01/03/06): crewHours 6 vs availableCrewHours 5.66, reserve 1.36, crew 1, machines 10, trucks 1.
- No overload batch probe was run; 07 is source-verified only.

## Settlement summary
Reserve constrains dispatch in the exercised snapshot; the reported headline crew hours and the dead `schedulableCrewSlots` contract are the material gaps.

## What remains unverified
No live model provider was invoked (no operator authorization). No full 365-day `--driver scripted_farm_year` replay was treated as evidence for this narrow lens; stage conclusions rest on the cited live-caller chains and the probes listed above. Where no probe is listed for a stage, that stage is source-verified only.
