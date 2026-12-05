# Stage 7 — Profit and repeatability (80)

| Dimension | Evidence (source-verified; runtime NOT probed) |
|---|---|
| Loop | create (stage 2) → rent day1/215 (stage 3) → notice day185 (stage 4) → renewal/termination; one share settlement schedulable any day, Night same day (stage 5) — a full notice+settlement cycle fits 365 days in source |
| Repeatability | fixed/grazing renewal reprices parcel leases; non-parcel leases continue silently (stage 4); terminated leases excluded everywhere (`payableLeaseInstallmentCents:369`, rent night `:341-343`, NAV `scoring.ts:1249`) |
| Guard paths | duplicate parcel, unknown lease/parcel/landlord, fixed-lease settle_crop_share, pending-haul lot, insufficient inventory — all reject with original state (handlers in stages 2/5) ✔ non-destructive except duplicate-id brick (F-LEASE-1) |
| NAV/obligations | contracted rent only for fixed/grazing (current term, paid-days by calendar `scoring.ts:1255-1267`); flex/share enter NAV only when settled/posted — a scheduled flex bonus above base is invisible to NAV until Night |
| Economics | flex: landlord = base + 50% of (revenue − baseRent) when revenue>base, floored at base — tenant never pays less than fixed rent, pays more in good years; trigger compares revenue cents to rent cents (units as designed in `parcel-transfers.ts:182-183`). Crop-share: tenant keeps 50% gross, bears 100% of (unsettled) input costs — can be negative. Fixed: catalog-band rent. Persona profitability depends on production prices outside source arithmetic here |
| File:symbol | `engine/scoring.ts#contractedLeaseRentCents`, `#scoreFarmRun`; `engine/lease-engine.ts#leaseStructureSettlement` |
| Verdict | Technical: Partially functional, repeatable for fixed leases; flex/share repeat requires a fresh `settle_crop_share` scheduling each cycle (no standing schedule) — by design. Economic: **Not verifiable** from source alone (no probe authorized); flex structure is one-sided against the tenant by construction. |

No fixed-seed 365-day run was executed (prohibited); terminal-state reachability is source-plausible only.
