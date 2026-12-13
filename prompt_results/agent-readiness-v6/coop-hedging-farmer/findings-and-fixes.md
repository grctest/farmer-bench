# Findings and fixes

Ranked by severity: Critical (core-loop blocker, state corruption, harness crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material friction), Low (localized schema/document/helper drift).

Counts: Critical 0, High 0, Medium 0, Low 2.

## F21-A - Low - Negotiated sale can take quantity from the caller when the accepted offer has no persisted quantity

- **Evidence (source-verified):** `src/farmbench/tools/registry/advanced-systems.ts:673-676` - `const quantity = acceptedOffer.quantity !== undefined && acceptedOffer.quantity > 0 ? acceptedOffer.quantity : numberArg(input, 'quantity', lot.quantity);`
- **Impact:** A negotiation accepted without an offer quantity lets the settling caller choose any quantity up to the lot size at the agreed unit price. It cannot oversell (`quantity > lot.quantity` returns `INVENTORY_SHORT`) and the price is still band-bounded, so this is a trust/consistency gap, not a money mint.
- **Exact fix:** In `submitNegotiationOffer` (`src/farmbench/engine/negotiation.ts#submitNegotiationOffer`), require and persist `quantity` on any offer that can be accepted, and in the `settle_negotiated_sale` handler require `acceptedOffer.quantity`; when absent, return `PRECONDITION_FAILED` with `enablingTool: reopen_negotiation` instead of reading caller `quantity`.
- **Positive regression:** Open an output negotiation for a lot of 500 bu, offer 100 bu, have it accepted, settle with caller `quantity=1` -> exactly 100 bu consumed and the agreed price applied.
- **Negative regression:** Accepted offer with no persisted quantity -> settle returns `PRECONDITION_FAILED`; lot quantity and cash are unchanged.

## F21-B - Low - Buyer-default collection path is unreachable at the published recovery constant

- **Evidence (source-verified):** `src/farmbench/engine/marketing-contracts.ts:163` `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0`; `:928-932` books `COLLECT-<contract>` only when `recoverableCents > 0`; `#settleDueCollections` (`:323`) pays due collection items.
- **Impact:** On a buyer default the receivable takes the 50% haircut and the collection leg is never scheduled, so the recovery mechanic promised by the surrounding comment is dead at the default value. The haircut is written off to `marketing` either way - no value is minted.
- **Exact fix:** Calibrate `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` to a positive published value (or remove the collection branch and its comment if zero recovery is the intended product decision). Keep the constant engine-owned; do not accept a caller recovery rate.
- **Positive regression:** With recovery 0.25, a recorded buyer default schedules `COLLECT-<contract>` and `settleDueCollections` posts cash/marketing on the due evening.
- **Negative regression:** No buyer default -> no collection item is scheduled; a second Night pass does not book a duplicate `COLLECT-<contract>`.

## Carried-forward items now verified fixed

- **F21-01 / F21-02 (roll/cancellation fee override):** the cancel path derives the fee from `CONTRACT_FEE_BANDS` and flags an out-of-band caller fee as `ignoredFeeOverride` (`marketing-contracts.ts:1605-1640`). Source-verified.
