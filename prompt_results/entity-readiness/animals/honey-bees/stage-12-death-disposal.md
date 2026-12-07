# Stage 12 - Death, disposal and disease failure

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Causes | varroa peak (day 190), queenlessness (7.5%/week), winter loss 25-35%, starvation, bloom spray | source-verified (catalog/constants) |
| Effective hives | dead colonies drop out of `effectiveHives`/pollination capacity on the next update | source-verified |
| Disposal/replacement | replacement costs the hive value; no receivable is minted for a dead colony | source-verified |
| Ledger/invariants | colony `valueCents` is scored; dead colonies carry no product lot | source-verified |
| Rollback | a contract/honey action on a dead colony is refused by the colony lookup | source-verified |

## Findings

None new. No money-mint path from a dead colony was found.
