# Stage 6 — Quality of service and enabling-tool gates

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Later `spray_field` enforces label/PHI/REI/applicator/weather gates | `tools/registry-work-orders.ts:1579-1683` (`checkStandardSprayBlocks` → `LABEL_VIOLATION`; `EXPIRED_STOCK`; applicator at activation) | source-verified | Present on booked path |
| Hired crew does not waive them | `coop-system.ts:690-701` requires the completed gated `spray_field` order | source-verified | Present on booked path |
| Immediate hire passes the same gates | `machinery.ts:2830-2864` → `crop-operations.ts#applySprayWorkOrder:965-1003` → `#applySprayWorkOrderCore:532-776` | source-verified | **No blocking gate** |
| `ENABLING_TOOL_REQUIRED` names the exact next tool | `machinery.ts:2071-2086` (plant/drill), `2819-2828` (spray missing inputs) | source-verified | Not emitted for a valid immediate spray |

## Trace
`spray_field` derives `sprayLegalContextWithBuffer` and calls `checkStandardSprayBlocks` (`registry-work-orders.ts:1613,1645-1664`), returning `LABEL_VIOLATION` for legal-mirror cuts (PHI/REI/setbacks) and recording non-legal cuts as violations/warnings (`1665-1683`). Applicator certification is enforced at activation (`1604-1605`). The immediate contractor path constructs a `status:'complete'` synthetic order with `operatorId:'CONTRACTOR'` and calls `applySprayWorkOrder` directly (`machinery.ts:2835-2863`). `applySprayWorkOrderCore` applies efficacy modifiers (drift, scouting, sub-label resistance, pollinator efficacy factor `0.9` at `723-733`) and stamps REI (`749-753`), but never calls `checkStandardSprayBlocks`, never records a compliance violation, and never checks applicator certification. It consumes chemical inventory (`579-627`). Thus a caller can pay 900–2250¢/acre for an off-label, PHI-violating or uncertified application that the public `spray_field` tool would refuse (SP-01, High). The booked path remains correctly gated, so the defect is specifically the immediate path.

## Verdict
**Not functional as advertised** — the defining enabling-tool gate is bypassed by the immediate hire.
