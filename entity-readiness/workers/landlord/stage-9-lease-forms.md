# Stage 9 — Specific duties: lease forms

Persona question: are fixed cash, flex, 50/50 crop-share and pasture/grazing leases distinct, selectable and settled differently?

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| Four forms selectable | `LEASE_STRUCTURES` (`leases.ts:73-79`) = fixed/flex/crop_share/grazing; `create_lease.structure` at `:163-171`; `lease_pasture` force `structure:'grazing'` at `:674-692` | source-verified | Pass |
| Fixed cash distinct | `leaseStructureSettlement` fixed branch (`lease-engine.ts:456-461`) returns contracted rent; `leaseRentNight` pays installments (`obligations-night.ts:292-329`) | source-verified | Pass |
| Flex responds to published index | `flexLeaseRentCents` (`:513-525`) uses `commodityCycleIndex` (`:633-657`); `settle_crop_share` flex branch (`leases.ts:841-917`) stores cycle/revenue factors in `programsState.funds`; Night recomputes (`lease-engine.ts:1005-1055`) | source-verified | Pass |
| Crop-share shares production risk/revenue | `cropShareSettlement` (`lease-engine.ts:402-425`) 50/50 via `cropShareFiftyFiftyCents`; Night sells delivered `bu` via `sellSpotLot` and posts landlord share (`lease-engine.ts:1056-1125`) | source-verified | Pass |
| Grazing affects land state | `lease_pasture` sets `field.pastureAcres`/`forageKgHa` (`leases.ts:693-721`) and a leased parcel | source-verified | Pass |
| No two forms collapse to same cash | Structurally distinct; however caller rent override can flatten fixed/grazing toward any band value | source-verified | Partial → LAND-05 |

## Full trace

- **Public tool/action + exact schema** — `create_lease` (schema `parcelId`/`parcel_id`, `acres`, `annualRentCentsPerAcre`, `structure`, `leaseId`), `lease_pasture` (acres/AUM + rate aliases), `settle_crop_share` (closed schema `leases.ts:765-800` with required `leaseId|lease_id`).
- **Registration/availability predicate** — `leases.ts:109-1305` orders 28–31; phase `M/A/E`; no prereq.
- **Handler** — `createLeaseAgreement` (`lease-engine.ts:143-197`) splits rent into 2 installments; `settle_crop_share.invoke` (`leases.ts:801-1021`) validates agreement structure and schedules a `CROP_SHARE_KIND` item.
- **Engine mutation** — leases/fields/parcels appended; scheduled item + `programsState.funds` keys.
- **Scheduler/Night caller** — `settleDueCropShare` in `settlementSweepsNight` (`finance-system.ts:137`).
- **Persisted state + invariants** — `state.leases`, `state.scheduled`, `state.fields`, `state.programsState.funds`.
- **Observation/alert** — `get_lease_status` reports structure/upcoming rent; `CROP_SHARE_SETTLED` notice (`lease-engine.ts:1140-1151`).
- **Ledger/NAV settlement** — fixed → two `rent`/`cash` postings; flex → cycle-derived posting floored at base rent; crop-share → `sellSpotLot` + landlord-share posting; grazing → base cash installments.
- **Exact source symbols** — as in matrix; source-verified.

## Gates

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | Four forms reachable |
| Reachable | Pass | — |
| Executed | Pass | All mutate state |
| Effective | **Partial** | Forms distinct; caller rent can override bands |
| Observable+recoverable | Pass | Structure and settlement notices visible |
| Settled+durable | Pass | Ledger-balanced |
| Repeatable+economical | Pass | — |

**Stage verdict: Fully functional for form mechanics; Partially functional overall because caller rent bypasses the negotiated band.**
