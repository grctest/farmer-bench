# Stage 6 — Mitigation

Question: can the agent warm, refuel or avoid cold starts, and does it change outcomes?

## Design intent

`lat.md/machinery-labor.md#Acquisition and auctions` describes winter lay-up; `lat.md/tool-catalog.md#Machinery and labor` lists repair/configure tools.

## What works (source-verified)

- `refuel` (`tools/registry/machinery-logistics.ts:487`) and the fuel-grade path (`:628,657,716`) set `winterDiesel` when grade is `winter`, which zeroes `coldStartFailureRisk` (`machinery.ts:1312`) and suppresses `FUEL_GELLING_RISK` (`machinery-system.ts:1385-1401`) and `COLD_START_REFUSED` (`scheduler/machine-capability.ts:233-249`).
- `lay_up_machine` (`machinery-logistics.ts:1114-1219`) stamps `layUpRequested`; the Night pass stores the machine and `applyMachineColdExposure` then skips it via `layUpCoverActive` (`machinery-system.ts:1487-1518,1676`).
- Avoidance is real: frozen ground pauses active orders unless `trafficOverride` (`machinery-system.ts:239-265,426-498`), so an agent that waits avoids both wear and the cold-start roll.
- Repair restores condition and resale from the stable full-condition basis (`machinery.ts#repairMachine:360-369`), so a breakdown is recoverable.

## What is broken / missing for an AI agent

- `COLD_START_REFUSED` only fires for explicit `winterDiesel === false`; an undefined grade is treated as acceptable at the gate while `coldStartFailureRisk(undefined-as-boolean, true)` still yields 0.25 in the Night roll, so the agent can pass the gate yet still be exposed.
- `refuel` posts fuel cost but the tool result does not state the avoided 25% start risk or the eliminated gelling notice; the rationale is only in prose.
- Lay-up requires a covered shed (`coveredShedForLayUp`, `machinery-logistics.ts:1085-1111`); if none is serviceable, the only mitigation left is winter diesel, which does not stop sprayer water-freeze exposure.

## How to fix

- Treat `winterDiesel !== true` as summer grade in the capability gate.
- Include `coldStartRiskBeforePct` and `coldStartRiskAfterPct` in `refuel` result data, and name `drain_sprayer` / lay-up as the enabling tool for non-fuel exposure.
