# Stage 3 — Reserve gate

A failed reserve genuinely blocks settlement: the listing flips to `not_sold`, no cash is posted and the machine stays in state. The failure is explicit and carries the realised price and relist fee.

## What works

- `auctionMeetsReserve` (`src/farmbench/engine/machinery.ts:1237-1251`) treats a missing reserve as met and otherwise compares the engine gross to the caller's reserve; it validates that the gross is a safe non-negative integer.
- `auctionHammerWithReserve` (`:1257-1274`) combines the realised gross and the reserve check; `settle_machine_auction` calls it (`machinery-auction.ts:189-198`) and, on failure, writes `status:'not_sold'` plus `realisedPriceCents` (`:199-207`) and returns `sold:false`, `reason:'reserve_not_met'`, `reserveMet:false`, `relistFeeCents:7_500`, `bookCents`, `grossCents` and `noisePct` (`:208-221`).
- No ledger posting occurs on the failed path; the machine remains in `state.machinery.machines`.
- A repeat settle returns `NEEDS_RELIST` (`:138-147`), so the agent cannot silently re-roll the noise on the same listing.

## What is broken or missing for an AI agent

- **The failed listing is not observable** (Stage 1): `observe-views.ts:483` filters only `open`, so the agent must rely on the one-time tool result to learn the failure.
- **The reserve is caller-set without guidance from the authoritative estimate.** Because the observation hammer uses a different seed/basis, an agent choosing a reserve from `grossEstimateCents` can systematically mis-set it.
- `settle_machine_auction` does not re-check `MACHINE_IN_USE` at settle time (only `list_machine_auction` does at `:51-53`), so a machine bound to a work order after listing could settle.

## How to fix

- Project `not_sold` listings into `sales.auctions` with the realised price and `enablingTool:'relist_machine_auction'`.
- Make the estimate authoritative (Stage 1) before advertising reserve guidance.
- Re-check `boundMachineIds` at settle and return `MACHINE_IN_USE` if newly bound.

## Evidence

Source-verified: `machinery.ts:1237-1274`; `machinery-auction.ts:138-147,189-221,51-53`; `observe-views.ts:483`. Runtime probe unavailable (F-07).
