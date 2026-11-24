# Stage 2 — Lease acquisition

**Current state: works.**

`create_lease` requires a catalog `parcelId`, rejects unknown/held parcels, and materializes a leased parcel plus a plantable field (`src/farmbench/tools/registry/leases.ts:69-174`). Default rent comes from the Story County band. `lease_pasture` now prices per acre or per AUM, persists positive rent, and materializes a pasture field (v3 NEW-4 FIXED). `settle_crop_share` derives structure from the agreement and rejects fixed leases (NEW-3 FIXED), and trigger-flex arguments are schema-accepted (NEW-2 FIXED). Auction settlement/reserve and renegotiation are wired (F9 FIXED). Source-verified, runtime not re-probed.
