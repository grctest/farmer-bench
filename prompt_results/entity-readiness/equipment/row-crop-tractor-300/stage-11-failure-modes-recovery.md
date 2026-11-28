# Stage 11 — Failure modes and recovery — Row-crop tractor (300 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: breakdown/grounded pauses with enabling tools | `engine/machinery-system.ts:508-514`; `observe-alerts.ts:2263-2265` |
| source-verified: empty tank / implement `POWER_UNIT_REQUIRED` | `tools/registry/machinery-logistics.ts:550-565` |
| source-verified: late 21-day delivery, configure/parts/calibration/lien codes | `tools/registry/machinery.ts:622-632`; `engine/machinery.ts#checkMachineConfigure:701`; `machinery-repair.ts`; `machinery-auction.ts` |

## Trace

Every failure (breakdown, empty tank, grounded field, cold-start refusal, overdue calibration, missing parts, late 21-day arrival, lien-blocked sale, rejected configure) returns a specific code before mutation with state unchanged and names an actionable next tool. A rejected work order consumes no hours, cash or inventory and has no harness-crash path. Evidence class: **source-verified**; no dispatcher probe.
