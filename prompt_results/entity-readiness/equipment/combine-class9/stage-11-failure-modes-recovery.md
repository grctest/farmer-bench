# Stage 11 — Failure modes and recovery — Combine (class 9)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: breakdown/grounded pauses with enabling tools | `engine/machinery-system.ts:508-514`; `observe-alerts.ts:2263-2265` |
| source-verified: full tank/mismatch/bad settings/overdue calibration | `engine/storage-logistics.ts:481`; `engine/harvest.ts#headerMismatchOutcome:347`; `engine/machinery.ts:1374`; `engine/machinery-system.ts:972` |
| source-verified: rock ingestion, muddy/frozen field, late 35-day arrival, cold start, parts, lien | `engine/harvest.ts:410`; `engine/machinery.ts:152,1307`; `tools/registry/machinery.ts:622-632`; `machinery-repair.ts`; `machinery-auction.ts` |

## Trace

Every enumerated failure returns a specific code before mutation with state unchanged and names an actionable next tool (`refuel`, `unload_grain`, `configure_machine`, `calibrate_equipment`, `repair_machine`, `lay_up_machine`, lien release). A rejected harvest mints no lot and consumes no hours, cash or inventory, with no harness-crash path. Evidence class: **source-verified**; no dispatcher probe.
