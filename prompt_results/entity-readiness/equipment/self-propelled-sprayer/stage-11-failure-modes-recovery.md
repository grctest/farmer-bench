# Stage 11 — Failure modes and recovery — Self-propelled sprayer

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: breakdown/grounded pauses with enabling tools | `engine/machinery-system.ts:508-514`; `observe-alerts.ts:2263-2265` |
| source-verified: `SPRAYER_UNCALIBRATED`, uncertified applicator, drift/bee gates | `engine/machinery-system.ts:1053-1062`; `engine/compliance-trade.ts`; `engine/crop-operations.ts:577` |
| source-verified: empty tank, missing parts, lien-blocked sale | `tools/registry/machinery-logistics.ts:550-565`; `machinery-repair.ts`; `machinery-auction.ts` |

## Trace

Every enumerated failure (breakdown, empty tank, overdue calibration, uncertified applicator, drift/bee rejection, grounded field, cold-start refusal, missing parts, lien-blocked sale) returns a specific code before mutation with state unchanged and names an actionable next tool (`refuel`, `calibrate_equipment`, `repair_machine`, `lay_up_machine`, certification, lien release). A rejected spray order consumes no chemical, hours, cash or inventory and has no harness-crash path. Evidence class: **source-verified**; no dispatcher probe.
