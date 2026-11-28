# Stage 6 — Mitigation

Question: can the agent warm, refuel or avoid cold starts, and does it change outcomes?

## Design intent

`lat.md/machinery-labor.md` describes winter diesel, lay-up and shed storage as mitigations.

## What works (source-verified)

- Winter diesel grade zeroes `coldStartFailureRisk` (**runtime-probed**: `(true,true)=0`).
- `lay_up_machine` and Night lay-up protect machines through cold soak and storm damage; refuel moves a machine into the fuel regime.

## What is broken / missing for an AI agent

- **F-05:** the scheduler capability gate checks `winterDiesel === false`, so a legacy machine with the field absent passes the gate yet still rolls 0.25 cold-start risk.
- No forward `daysUntilFreezingSeason` to time mitigation.

## How to fix

Gate on `winterDiesel !== true`; expose the freeze countdown so mitigation can be scheduled ahead of the threshold.
