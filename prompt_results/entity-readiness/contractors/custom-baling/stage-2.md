# Stage 2 — What it actually does versus what it only records

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Hire records crew-days/week/field/acres/cost but no feed inventory | `machinery.ts:2391,2414` (`recordedOnly`), `coop-system.ts:743-749,1141-1146` | source-verified | True for **booked** path only |
| No hidden caller creates dry feed | `coop-system.ts:743-749` no-op for recorded-only | source-verified | True for bookings |
| Immediate hire creates a forage lot | `machinery.ts:2729-2801` → `applyForageWorkOrderCompletion:948-1037` → `baleForage:651-695` | source-verified | **Contradicts "recorded only"** |

## Trace
Booked path: `effectKind:'recorded_only'` (`machinery.ts:2414`) makes Night return unchanged state (`coop-system.ts:743-749`) and post cost only (`1141-1199`). Immediate path: if a windrow exists for the field (`machinery.ts:2734-2737`), the handler builds `WO-CONTRACTOR-BALE` and calls `applyForageWorkOrderCompletion` (`2752-2800`), which invokes `baleForage` (`forage.ts:993-1001`). On success a forage lot is appended (`baleLotId`, `machinery.ts:2799`) and priced with state-derived quality/moisture factors (`forage.ts:682-695`); on failure a `FORAGE_BALE_BLOCKED` notice is returned and the handler refuses with `enablingTool` (`machinery.ts:2781-2797`). Thus the hire does not *cure* hay (it applies whatever moisture/quality the windrow has), but it does create feed inventory — a material divergence from the documented "recorded only, no feed" contract (BA-02).

## Verdict
**Partially functional** — recorded-only bookings are honest; immediate hires create real feed lots under real gates.
