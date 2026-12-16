# Findings and fixes - adaptive strategy-switching farmer

Source-only audit; no runtime probe. F15-01/F15-03 are treated as resolved per the prompt and were not re-reported.

## F15-02 (Medium) - `retire_enterprise target=livestock` wipes herds without settling anything

- Claim (source-verified): in `src/farmbench/tools/registry/diversification.ts:644` (`retire_enterprise`), the `livestock` branch returns `{ ...state, livestock: [] }` with a retired count. The apiary branch in the same handler clears `apiary`, `apiarySeams` and rewrites `apiaryContracts`. The livestock branch settles no inventory, work orders, contracts, or herd book value.
- Effect: a pivot out of livestock silently removes herd assets (a NAV drop with no ledger write-off), can orphan structures/housing, milk/meat lots, processor bookings and contracts, and leaves dependent domains to discover the gap. It is a state-consistency defect, not a cash mint.
- Fix: route the livestock target through the same settlement as a paid sale/disposal per herd (write off carrying value through `livestockWriteOffEntries`, cancel or reassign dependent work orders, close processor/forward contracts) before clearing the array; mirror the apiary branch's explicit cleanup.
- Positive regression: retiring one livestock enterprise posts a balanced write-off, cancels its work orders and leaves inventory and other enterprises intact.
- Negative regression: with an active forward contract or pledged lot, retirement is refused with the contract/lien enabling tool instead of wiping the herd.
