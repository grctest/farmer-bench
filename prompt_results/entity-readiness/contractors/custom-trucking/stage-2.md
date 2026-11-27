# Stage 2 — What it actually does versus what it only records

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Hire changes only crew-days + expense ledger | `machinery.ts:2391,2414` (`recordedOnly`), `coop-system.ts:743-749,1141-1146` | source-verified | True for **booked** path only |
| No hidden caller moves grain on a trucking booking | `coop-system.ts:743-749` no-op for recorded-only | source-verified | Present |
| Immediate hire with lot+bushels moves grain | `machinery.ts:2905-2940` → `crop-haul.ts#applyHaulWorkOrder:139-226` | source-verified | **Contradicts "recorded only"** |

## Trace
Booked path: `RECORDED_ONLY_CONTRACTOR_SERVICES` includes `trucking` (`machinery.ts:423-427`); Night returns unchanged state for `recorded_only` (`coop-system.ts:743-749`) and posts cost only (`1141-1199`). Immediate path: with `lotId` and positive `bushels`, `WO-CONTRACTOR-HAUL` is built and `applyHaulWorkOrder` runs (`machinery.ts:2905-2940`), debits the source lot, posts a `storage`/`cash` fee and creates an elevator receiving lot (`crop-haul.ts:156-226`). Without `lotId`, `ENABLING_TOOL_REQUIRED` fires (`machinery.ts:2551-2561`). The recorded-only claim is true only for the advertised booking flow (TR-02).

## Verdict
**Partially functional** — recorded-only bookings are honest; immediate hires genuinely move grain.
