# Stage 5 — Task assignment, review and delegation

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `settle_elevator` lot/location/lien/standing checks | `src/farmbench/tools/registry/logistics.ts:1352-1473` | source-verified |
| `NOT_AT_ELEVATOR` | `src/farmbench/tools/registry/logistics.ts:1381-1418` | source-verified |
| `ORG_OWNER_ID` binding in creator/lease paths | `src/farmbench/tools/registry/community.ts:1439-1452` | source-verified |
| Alias normalisation | `src/farmbench/tools/registry-types.ts:325` | source-verified |

## Complete trace

- Replay guard runs first, then lot lookup, sale gate, lien guard, location, blacklist and price derivation; any failure returns unchanged state.
- Caller price/basis/premium are accepted for compatibility but never used in live lot settlement.
- No caller grade label overrides `buildSettlementTicket`.

## §3 specific checks

- A rejected delivery neither mints cash nor loses the lot.
- Caller-supplied price/grade cannot override the authoritative ticket.

## Findings raised here

- None beyond those in `findings-and-fixes.md`.
