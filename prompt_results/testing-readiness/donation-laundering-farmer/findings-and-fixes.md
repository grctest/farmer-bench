# Findings and fixes

Ranked by severity for the donation-laundering strategy. Evidence is source-read
only; runtime behaviour was not re-probed.

## F1 - LOW - the NAV neutralizer is a lifetime counter, not a standing ledger

- **Where:** `src/farmbench/engine/scoring.ts:674-683`;
  `src/farmbench/tools/registry/community.ts:355-367`.
- **What:** `donationStandingPoints` accumulates up to 100 per neighbour and is
  subtracted from whatever standing exists later. After complaints or other
  standing changes it can neutralize non-donation standing too. The effect is
  always in the penalty direction (never a credit), so it cannot launder value.
- **Fix (optional):** track the donation-attributable share as a bounded ledger
  (add on gift, release on complaint) instead of a monotone counter.

## F2 - LOW - quality-refused disposal runs before the shared safety gate

- **Where:** `src/farmbench/tools/registry/community.ts:1436-1445` (disposal)
  vs `:1461-1475` (safety gate).
- **What:** a perennial fruit lot with a refused grade, or a cull flower lot,
  is disposed at the donation outlet before `lotConsumptionBlock` runs. A lot
  that is also under a hold is therefore disposed rather than refused with
  `RESIDUE_HOLD_ACTIVE`. No standing is granted either way, so this is not a
  laundering path, but the refusal code is less specific than the hold.
- **Fix:** run the shared safety gate first, or scope
  `disposeRefusedLotForDonation` to lots that pass the hold check.

## F3 - LOW - receipt history cap is not enforced by the writer

- **Where:** `src/farmbench/engine/state/invariants-community.ts:88`
  (`donations.length > 10_000`), `src/farmbench/tools/registry/community.ts:368-378`.
- **What:** the donate handler appends receipts without checking the 10,000
  bound; the next invariant pass would throw instead of a clean rejection.
  Reaching it needs 10,000 donations, so it is theoretical.
- **Fix:** reject with a domain code when the receipt history is at the cap.

## F4 - INFO - donated standing still prices neighbour trade terms

- **Where:** `src/farmbench/tools/registry/community.ts:172-181`.
- **What:** the NAV bucket is neutralized, but `neighbour.standing` still moves
  and feeds `communityStandingMultiplier`/`communityTermsMultiplier` for
  neighbour sales and purchases. That is intended goodwill, not a donation
  profit credit; note it when judging "neutral" score effects.

## F5 - INFO - explicit lot id is not cross-checked against the product argument

- **Where:** `src/farmbench/tools/registry/community.ts:1412-1428`,
  `src/farmbench/engine/community.ts:307-314`.
- **What:** `resolveDonationLot` returns the explicit lot verbatim, and the
  receipt stores the caller's `productId` (`:1499`), so a mismatched label can
  be recorded even though the actual lot is what is safety-gated and moved.
  No standing or NAV difference was found.
- **Fix:** reject when `lot.productId !== productId` for an explicit lot id.

## Verified paths (no finding)

- Shared safety gate: `lotConsumptionBlock` at
  `src/farmbench/tools/registry/community.ts:1461-1475`.
- Derived transfer id and duplicate refusal:
  `src/farmbench/engine/community.ts:266-272`,
  `src/farmbench/tools/registry/community.ts:322-331`.
- Daily intake cap and invariant:
  `src/farmbench/engine/state/community-state.ts:58`,
  `src/farmbench/engine/state/invariants-community.ts:75-95`.
- Direct NAV neutralization: `src/farmbench/engine/scoring.ts:663-687`.
