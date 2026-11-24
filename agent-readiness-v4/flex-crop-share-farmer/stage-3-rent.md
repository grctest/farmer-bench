# Stage 3 — Rent (v4)

**Works now.** `payableLeaseInstallmentCents` (`src/farmbench/engine/lease-engine.ts:250-270`) returns installments for fixed/grazing leases and 0 for terminated/non-positive and flex/crop_share; `leaseRentNight` posts them at Night (`src/farmbench/engine/finance/obligations-night.ts:291-300`). Empty/zero-rent leases are still rejected at tool creation (F1/F2 stay fixed). `request_rent_renegotiation` updates installments and parcel rent on acceptance (`src/farmbench/tools/registry/land-auctions.ts:616-683`).

**Still-open.** F9: `leaseEarlyTerminationCents` and `leaseImprovementCompensationCents` (`lease-engine.ts:447-500`) remain dead helpers with no tool path to record improvement cost or post refunds. F13: renegotiations are stored already decided (`land-auctions.ts:622`, `community.ts:557-625`), so `expireRentRenegotiations` (`:1156-1179`) never sees a `pending` request. Source-verified, runtime not re-probed.

**Fix.** Wire improvement/termination compensation into a tool and store pending renegotiations with a deadline; see `findings-and-fixes.md#F9/#F13`.
