# Stage 10 - Interaction with land, finance and events

Stage verdict: **Fully functional** technically.

A lease binds a real parcel and materializes a real field, land state reflects the tenure and rent, and landlord events (renewal, rent call, clawback) mutate persisted state. Crop-share output reaches the ordinary sale path with grade gates intact.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Field binding | `create_lease` adds `land.parcels` (tenure leased, annual rent) and a plantable `fields` entry (registry/leases.ts:475-535). |
| Land state | `conservationRestriction` and CRP cover affect agronomy (agronomy.ts:1282); set-asides via programs. |
| Events | Renewal on the notice day (lease-engine.ts:1583-1650); rent installments (obligations-night.ts); clawback (transfers-night.ts:375-390); renegotiation expiry (1812-1846). |
| Crop-share channel | `crop_share_settlement` scheduled items are reserved against lots (`cropShareReservedQuantity`, market-sale-paths.ts:39-57) and settled at Night with grade-priced values (lease-engine.ts:1160-1400). |
| No bypass | Crop-share grain moves through the normal inventory/sale gates; the lease path does not post a caller grade or price. |

## Findings

None.
