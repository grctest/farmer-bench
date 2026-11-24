# Stage 4 — Rent and settlement

**Current state: works.**

`leaseRentDueToday`/`leaseInstallments` post real dated payable entries at Night; the zero-rent crash is guarded (`src/farmbench/engine/lease-engine.ts:216-226`, `src/farmbench/engine/finance/obligations-night.ts`). Flex/crop-share leases no longer double-charge base rent in the intended flow (F4 FIXED), the payable wall no longer lists phantom base-rent installments for them (NEW-1 FIXED), and 50/50, cycle-flex and trigger-flex settlement all post single balanced ledger entries. `settle_crop_share` validates the agreement structure (NEW-3 FIXED). Source-verified, runtime not re-probed.
