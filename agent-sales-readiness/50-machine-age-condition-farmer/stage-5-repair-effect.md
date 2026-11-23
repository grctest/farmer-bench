# Stage 5 — Repair effect

Repair is genuinely functional: `repair_machine` raises condition, rescales resale value from the stable basis, posts cash/parts, and schedules downtime. But the machine is immediately `outOfService` until `readyTick`, and the engine quote is computed from the *same* basis that prices the gain, so a dealer repair cannot create holding NAV — it breaks even at best, loses money at express rates. Only the half-price yard branch can be NAV-accretive, and gated on parts and skill.

## What works

- `repair_machine` is registered (phase M/A/E, `src/farmbench/tools/registry/machinery-repair.ts:30-36`; included via `registry/machinery.ts:582` and `registry.ts:162`) and its arguments (`machineId`, `conditionGain`, `vendor`, `express`, `workerId`) are in the fallback schema (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.repair_machine`).
- The handler validates condition gain (`:49-68`), enforces dealer/yard vendor rules and operator skill (`:69-113`), consumes a `spare-parts` lot for yard repairs (`:114-154`), computes downtime via `repairDowntimeDays` (`:166-173`; `machinery.ts:494-522`) and quotes cost from `fullConditionValueCents(machine)` (`:174-184`; `machinery.ts:525-537`). [[lat.md/machinery-labor#Machinery wear]]
- Real mutation: `repairMachine` adds the condition gain and recomputes `resaleValueCents` via `resaleValueAtCondition` (`machinery.ts:216-230,243-255`); the handler writes it back with `outOfService:true`, `readyTick`, `repairTimeDays` and `repairVendor` (`registry/machinery-repair.ts:205-223`) and posts a balanced ledger entry (`:224-250`). `completeReadyRepairs` in the machinery system returns it to service at the ready tick (`src/farmbench/engine/machinery-system.ts:136`).
- The scripted driver actually calls this tool on grounded/broken machines (`src/farmbench/runner/scripted.ts:224-241,265-281`), and a lifecycle driver calls it on out-of-service machines (`src/farmbench/runner/lifecycle-drivers.ts:1301-1315`), so it is exercised in committed runs.

## What is broken or missing for an AI agent

- **Repair cannot compound NAV on the dealer path.** Gain in `resaleValueCents` is `B × gain/100` where `B = fullConditionValueCents` (`machinery.ts:226,243-255`); dealer cost is exactly `repairQuoteCents(B, gain, express) = B × gain/100` (`:525-537`; `registry/machinery-repair.ts:174-184`). Holding NAV (resale bucket up, cash down) is unchanged, and express costs 1.5× (`:534-536`). This is deliberate anti-compounding documented at `lat.md/machinery-labor.md:11`, but it means the persona's "recover repair spend in NAV" edge does not exist.
- **Yard repair is the only accretive branch.** Cost is `round(quotedCents/2)` plus the consumed `spare-parts` lot's `valueCents` (`registry/machinery-repair.ts:138-153,181-184`), with a skill floor of 0.5 for a named worker (`:105-110`) and `PARTS_UNAVAILABLE` otherwise (`:120-129`). The agent must already hold a stocked part and crew; the observation does not advertise this route. [[lat.md/tool-catalog#Machinery and labor]]
- **Downtime is a real opportunity cost.** Repairs take `repairDowntimeDays` (2–4 base days plus parts delay, less express/yard: `machinery.ts:494-522`), and the scripted driver skips machines with a pending `readyTick` (`src/farmbench/runner/scripted.ts:224-226,270-272`), so value may sit unrealised while work orders pause.
- `maintenanceScheduled` repairs price from the same basis (`src/farmbench/engine/machinery-system.ts:1055-1068`) but add a fixed fee, so scheduled maintenance is strictly NAV-negative; an agent optimizing for the score should avoid it unless upkeep/debt effects matter.

## How to fix

- If repair-to-resale is meant to be profitable, break the quote/basis symmetry: price repair from hours and parts (`repairPartsDelayDays`, catalog parts cost) rather than `B × gain/100`, or pay a documented condition premium on resale that exceeds the linear basis.
- Publish the net-NAV delta of a repair in tool response data (`registry/machinery-repair.ts:259-272`) — `valueGainCents`, `costCents`, `netNavCents` — so the agent can see that dealer repair is neutral and yard repair is the accretive route.
- Add an observation alert on a grounded/out-of-service machine naming `repair_machine` with the cheapest available vendor and `readyTick` (the tool-catalog [[lat.md/tools#Observations]] already labels recovery paths for paused orders), and add a seed-1 counterfactual asserting yard-repair NAV > dealer-repair NAV > no-repair NAV.

## Evidence

Source-verified: `registry/machinery-repair.ts:30-36,49-68,105-184,205-250,259-272`; `machinery.ts:216-230,243-255,494-537`; `machinery-system.ts:136,1055-1068`; `scripted.ts:224-241,265-281`; `lifecycle-drivers.ts:1301-1315`; `input-schema-fallbacks.json#tools.repair_machine`. The single seed-1 probe was a no-op loop and did not invoke `repair_machine`. [[lat.md/machinery-labor#Machinery wear]]
