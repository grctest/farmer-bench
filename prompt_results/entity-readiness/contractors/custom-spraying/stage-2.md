# Stage 2 — What it actually does versus what it only records

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Hire alone does not change crop/pest state | `machinery.ts:2802-2829` (needs product + rate before effect) | source-verified | Only if no product/rate |
| Immediate use rejected with `ENABLING_TOOL_REQUIRED` | `machinery.ts:2067-2088` (plant/drill only); `2813-2829` (spray missing product/rate) | source-verified | **False for a valid spray hire** |
| Observation points to `spray_field` | `machinery.ts:2824` (`enablingTool:'spray_field'`) | source-verified | Only on missing product/rate |
| After booked window, `spray_field` bound to crew-days moves pest/residue/quality | `coop-system.ts#boundSprayApplication:690-701,1108-1120`; `registry-work-orders.ts:1697-1699`; `crop-operations.ts#applySprayWorkOrder:965-1003` | source-verified | Booked path real |

## Trace
Two distinct paths exist. (1) Immediate with `productId` + positive `rateLPerAcre`: the handler builds `WO-CONTRACTOR-SPRAY` and calls `applySprayWorkOrder` (`machinery.ts:2830-2864`), which consumes inventory, applies efficacy/residue/REI effects (`crop-operations.ts:532-776`) — a real crop effect, not a booking stub. (2) `bookOnly`/`startDay`: a `contractor_booking` item is persisted with `effectKind:'field_effect'` (`machinery.ts:2404-2442`) and Night refuses to charge unless a completed `spray_field` work order with matching `bookingId` exists (`coop-system.ts:690-701,1108-1120`). The observation's `spray_field` hint appears only in the *missing inputs* branch (`2824`); a valid immediate hire returns `effect:'spray_applied'` (`2864`) with no enabling hint. This directly contradicts the prompt's defining enabling-tool case (SP-01).

## Verdict
**Not functional as advertised** — the booked enabling path works; immediate use is neither rejected nor gated.
