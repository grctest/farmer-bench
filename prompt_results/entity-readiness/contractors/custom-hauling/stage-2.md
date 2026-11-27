# Stage 2 — What it actually does versus what it only records

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Hire changes only crew-days + expense ledger | `machinery.ts:2391,2414` (`recordedOnly`), `coop-system.ts:743-749,1141-1146` | source-verified | True for **booked** path only |
| No hidden caller moves grain on a haul booking | `coop-system.ts:743-749` returns unchanged state for `recorded_only` | source-verified | Present |
| Immediate hire with lot+bushels moves grain | `machinery.ts:2905-2940` → `crop-haul.ts#applyHaulWorkOrder:139-226` | source-verified | **Contradicts "recorded only"** |
| Observation tells next enabling tool | `machinery.ts:2557` (`schedule_delivery`), `3025-3027` (`haul_load`), `coop-system.ts:1190` | source-verified | Partial |

## Trace
Booked path: `RECORDED_ONLY_CONTRACTOR_SERVICES` includes `hauling` (`machinery.ts:423-427`), so the scheduled item gets `effectKind:'recorded_only'` (`2414`) and Night returns unchanged state before any field effect (`coop-system.ts:743-749`), then posts cost, not grain (`1141-1199`). Immediate path: when `lotId` and positive `bushels` are supplied, the handler builds `WO-CONTRACTOR-HAUL` and calls `applyHaulWorkOrder` (`machinery.ts:2905-2940`), which verifies lot quantity (`crop-haul.ts:147-155`), posts `ELEVATOR_HANDLING_CENTS_PER_BU` as `storage`/`cash` (`156-167`), debits the source lot and creates a `L-<order>-ELEV` receiving lot at the elevator (`168-226`). Without `lotId`, `ENABLING_TOOL_REQUIRED` fires (`machinery.ts:2551-2561`). Thus the recorded-only claim is true for the advertised *booking* flow but false for the documented immediate hire — a materially misleading service description (HL-02).

## Verdict
**Partially functional** — recorded-only bookings are honest; immediate hires genuinely move grain.
