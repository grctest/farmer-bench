# Stage 8 — Interaction with fields, herds, machines and staff

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Booking consumes a real field and phase M/A/E | `machinery.ts:2016-2017,2089-2095` | source-verified | Present |
| Later application changes only that field's crop/pest state | `machinery.ts:2835-2863`; `crop-operations.ts:542-545,628-776` | source-verified | Present |
| Crew-days substitute without double-counting labour | `machinery.ts:2955-2957,3041-3043` | source-verified | Present |
| Downwind apiary/sensitive neighbour gates the real application | `crop-operations.ts:718-728` (pollinator efficacy factor), `application-constraints.ts#pollinatorAllowed:269-270` (in `spray_field` only) | source-verified | **Immediate path uses only an efficacy factor** |

## Trace
The synthetic spray order carries the booked field id (`machinery.ts:2838`) and `applySprayWorkOrderCore` maps only that field (`crop-operations.ts:542-545,628-629`). A `sprayerMachineId` supplied by the caller is used for residue recording (`crop-operations.ts:991-1002`) but the synthetic order itself sets `machineId:'CONTRACTOR'` (`machinery.ts:2840`). Apiary proximity is modelled as a 0.9 efficacy multiplier when a flowering stand lacks a pollinator notice (`723-728`); the hard `pollinatorAllowed` gate (`application-constraints.ts:270,440`) is invoked by the `spray_field` handler, not by the contractor path. This is another instance of SP-01: a hire can spray a flowering field beside a hive without the public tool's pollinator block or violation booking.

## Verdict
**Partially functional** — field isolation is real; neighbour/pollinator protection is weakened on the immediate path.
