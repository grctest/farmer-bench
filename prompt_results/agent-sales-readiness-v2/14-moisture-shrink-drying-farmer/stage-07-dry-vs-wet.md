# Stage 7 - Dry-versus-wet choice

Compare the two routes under a fixed seed; both must settle real cash, not just
print a notice.

## Trace (source-derived, not re-probed)

- **Sell wet:** `sell_spot` accepts a lot below the severe gate, applies scale
  shrink and a drying fee, and posts cash (`markets.ts:950-979`). Above the
  severe gate it refuses with `ELEVATOR_REJECTED` (`markets-tool-sell-spot.ts:482-506`).
- **Dry first:** `manage_storage dry_batch` charges the drying cost to cash,
  lowers moisture, regrades the lot, and later the sale has a smaller shrink and
  no drying fee above the gate (`storage.ts:1012-1043`, `crop-quality.ts:2756`).

So both routes post real ledger entries. Which nets more is an arithmetic
comparison of (shrink loss + elevator fee) against (on-farm drying cost + fuel +
residual shrink), which depends on the catalog rates and cannot be declared
without a run.

## Evidence matrix

| Route | Cash effect | Source | Evidence |
|---|---|---|---|
| Sell wet | shrink + elevator fee | markets-tool-sell-spot.ts:520-564; markets.ts:950-979 | source-verified |
| Dry then sell | dryer cost now, less shrink later | storage.ts:1012-1043; crop-quality.ts:2756 | source-verified |
| Better route | rate-dependent | - | not re-probed |

## Assessment

Both routes are real; neither is a notice-only stub. The economically better
route is not asserted here.
