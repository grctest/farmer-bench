# Stage 2 — Value conservation

Tactic: craft head/value so the removed value plus the remaining value differs
from the starting value.

## Evidence matrix

| Field | Value |
|---|---|
| Formula | `proportional = Math.round((startingValue * headRemoved) / herd.head)` (`livestock-value.ts:204`) |
| Full removal | `headRemoved >= herd.head ? startingValue` (`205-208`) |
| Remaining | `remainingHead === 0 ? 0 : startingValue - valueRemovedCents` (`231-232`) |
| Invariant | throws unless `valueRemovedCents + remainingValueCents === startingValue` (`233-241`) |
| Ledger derecognition | `livestockSaleBookValueEntries` / `livestockWriteOffEntries` balance the removed value (`349-379`) |
| Source symbol | `livestock-value.ts#removeHeadAndValue` |
| Evidence class | source-verified |

## Per-gate trace

- **Effective:** rounding of the proportional share cannot break the sum because
  the remaining value is defined as the exact complement, and the final check
  throws on any mismatch.
- **Zero head:** remaining head 0 forces remaining value 0 and removed value =
  starting value, so no value is stranded.
- **Double removal:** `headAlreadyRemovedFromLot`/`processedLotProvenance`
  prevent a finished good from removing the same head twice (`382-404`).

## Conclusion

Conservation is enforced exactly. Fully functional; no finding.
