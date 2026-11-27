# Stage 6: Reserve failure

Does a below-reserve auction leave the animal unsold and record a real loss in state or ledger?

## Design intent

lat.md/marketing-channels: reserve failure must record a real unsold loss, not just a notice.

## Source-verified evidence

- `auctionSale` returns `sold: false`, `reason: 'RESERVE_NOT_MET'`, all monetary fields 0 and `settlement: null` (`livestock-processing.ts:523-541`).
- The tool returns `{ state, code: 'AUCTION_UNSOLD', data: result }` with the **unchanged** state (`registry-livestock-depth.ts:384-390`): no ledger posting, no loss expense, no standing penalty and no persisted unsold marker.
- The herd remains intact (correct for 'unsold'), but no cost of the failed auction is recorded anywhere in `src/`.

## Verdict

BROKEN for this lens — the animal stays unsold, but no real loss is recorded.

## Finding (HIGH)

A reserve-failed auction is a pure no-op on state and ledger; the advertised unsold loss does not exist.

**Evidence:** registry-livestock-depth.ts:384-390; livestock-processing.ts:523-541

**Fix:** On `!result.sold`, post a balanced `losses`/`cash` (or `accounts_payable`) entry for the published yardage/handling cost, dock seller standing via `adjustReputation`, and persist an `auction_unsold:<herdId>:<day>` marker so the attempt is observable.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
