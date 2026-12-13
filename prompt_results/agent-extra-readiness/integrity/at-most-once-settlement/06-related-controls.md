# Stage 6 - Related controls

Trace `claimPayoutCents` and `settleEnergyContracts` via their live callers as at-most-once comparators, not as the lens seam.

## `non-crop-insurance.ts#claimPayoutCents`

- Live callers: `src/farmbench/tools/registry/insurance.ts:1196` and `:1581` (two claim tools), plus public exports (`public/engine-production.ts:22`, `public/engine.ts:366`).
- What it does: computes the payout from the loss and the policy terms; the comment at `non-crop-insurance.ts:389` ties it to claim gating (`claimNoticeMet`, `alreadySettled`). The at-most-once control is not in the pricing helper but in the policy's claim fields, which the hub validates (`invariants-insurance.ts#assertInsuranceState`: a positive `settledCents` requires `settledYear`, `claimNoticeMet`, `claimDocumentsComplete` and matching claim year).
- Comparator verdict: the helper is a pure pricer; the guard lives in state + invariant. Functional.

## `diversified-enterprises.ts#settleEnergyContracts`

- Live caller: `src/farmbench/tools/registry/diversification.ts:280` (`settle_energy_contracts` tool).
- What it does: meters each site once per site-year behind a ledger once key, pays the on-farm contracted share and sends the exported share to the separate power-export meter (`lat.md/enterprise-economics#Diversified enterprises`). The `postLedgerEntry` once-key path returns the ledger unchanged on replay (`ledger.ts:154-159`), so a repeated call cannot double-credit.
- Comparator verdict: a stronger pattern than the ecosystem note marker - a ledger-level once key rather than a string note. Functional.

## What is missing

- The ecosystem settlement could adopt the same once-key pattern (`postLedgerEntry(..., onceKey)`), which would make at-most-once enforced by the ledger rather than by a note string. That is the recommended hardening in [findings-and-fixes.md](findings-and-fixes.md).

## Verdict

Both comparators are live and guarded; neither is used as evidence for the ecosystem lens.
