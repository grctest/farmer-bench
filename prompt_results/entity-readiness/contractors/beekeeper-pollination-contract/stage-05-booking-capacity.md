# Stage 5 — Booking, lead time and capacity

**Gate verdict: Fully functional** (source-verified).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Offer ID format | Pass | `POLL-<year>-<field>-<start>-<end>` or `POLL-<year>-<start>-<end>` (`registry-apiary-contracts.ts:188,206`). |
| Unique IDs | Pass | Keyed on year+field+window; invariant rejects duplicate contract IDs (`invariants-livestock.ts:529-532`). |
| Capacity = living, unreserved | Pass | `maxHives` counts population>0, health>0, not reserved (`registry-apiary-contracts.ts:163-177`). |
| `hiveCount` positive integer | Pass | Rejected otherwise (`386-392`). |
| Over-capacity fails safely | Pass | `OVER_CAPACITY` (`393-399`). |
| Over-reservation | Pass | Reservation set is re-checked at accept (`400-423`); invariant rejects overlapping accepted contracts on one colony (`invariants-livestock.ts:607-623`). |
| One contract per year | Pass | Offers bump `yearIndex` when a contract exists (`158-162`); `DUPLICATE_YEAR` guards (`352-364,424-437`). |
| `max_colonies` 30 | Pass by construction | Apiary cap is 30 (`apiary.json:8`); the contract handler does not re-check it but cannot exceed the apiary size. |

## Trace

- **Tool / schema:** `accept_contract` with `offerId`, `hiveCount`.
- **Handler:** colony selection is deterministic (first N unreserved)
  (`registry-apiary-contracts.ts:408-416`).
- **Engine mutation:** contract appended, seams written (`451-527`).
- **Scheduler / Night:** settlement at `endDay` (stage 10).
- **Persisted state / invariants:** `assertApiaryContracts` checks IDs, colony
  membership, duplicate colony within a contract, and cross-contract overlap
  (`invariants-livestock.ts:522-624`).
- **Observation / alert:** `inspect_contracts` returns all contracts.
- **Ledger / NAV:** deposit only (stage 10).
- **Source symbols:** `pollinationOffers`, `assertApiaryContracts`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

Offer generation is stricter than "one contract per target year per field": a
single accepted contract advances the offer year, so the service effectively
allows one contract per year. That is not a defect, but the design text should
not promise per-field multiplicity.
