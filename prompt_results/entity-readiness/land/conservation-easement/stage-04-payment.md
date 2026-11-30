# Stage 04 — Payment

**Stage verdict:** Payment posts once from state; annual payout-day expectation unmet (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| Annual amount from persisted acres × published rate | `land-enterprises.ts:168-170` | source-verified |
| Ledger posts `gov_payments` credit / `cash` debit once | `:189-205` | source-verified |
| No caller label admitted | handler passes `state.clock`/state acres | source-verified |
| Payment day published / Night posts annually | absent from `publishedLandEnterpriseBands` and `advanceLandEnterpriseNight` | **C-01** — source-verified |

**Trace:** enrollment → `postLedgerEntry` → `accountBalanceCents` → `state.finance.cashCents` → `computeNav`. Booking at enrollment is consistent with `lat.md/land-water.md:83`, so this is doc-consistent drift from the prompt, not a money mint.

**Findings:** [C-01](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — C-01/C-02 booking and partial-acre scope caveats**. Current authority/authorities: `land-enterprises.ts#LAND_ENTERPRISES.conservation_easement / #enrollLandEnterprise / #advanceLandEnterpriseNight`. No dispatcher probe, live provider, `bun test` or full suite was run.
