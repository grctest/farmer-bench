# Stage 8 — Interaction with the enterprise it serves (`generator_auto_transfer`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Switch keeps other powered assets alive | `power-system.ts#powerAvailable` (155–164), `generatorUsable` (124–141) | source-verified |
| Control Night no-op | `automation.ts#runNightAutomations` (384–391, 627–641) | source-verified |
| Named downstream reads | `automation-effects.ts#autoFeed` (106–118), `#autoMilking` (229–237) | source-verified |

## Complete trace

Control case (no asset/power/rule) leaves state unchanged. The switch's value is that `powerAvailable` can return true during an outage only when `generatorUsable` holds — which includes a serviced switch (135–140) — so other powered automation keeps running. Named downstream comparisons (feeder `inventory −kg`→`feedReserveKg +kg`, milker `missedMilkings:0`/`lastMilkDay`) confirm the real-persisted-delta pattern; the switch acts through the shared power seam rather than minting its own product. A failed/unpowered switch emits a specific reason with an enabling tool. G-F1 means the switch cannot actually fail via wear, weakening this gate. Evidence: source-verified; runtime not probed.

No independent finding for this stage.
