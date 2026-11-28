# Stage 6 — Payroll analogue: no cash, only standing

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Product donation posts no sale/receivable | `src/farmbench/tools/registry/community.ts:1281-1305` | source-verified |
| Cash donation posts `charity` debit only | `src/farmbench/tools/registry/community.ts:1346-1352` | source-verified |
| `buildSettlementTicket` never in donation path | `src/farmbench/tools/registry/community.ts:1195-1369` | source-verified |
| Generic trade can mint a sale on same neighbour | `src/farmbench/tools/registry/community.ts:726-756` | source-verified |
| NAV neutralizes donated points | `src/farmbench/engine/scoring.ts:400-422` | source-verified |

## Complete trace

- Donation handler debits inventory (product) or cash (cash gift), writes a `DonationRecord` and standing delta; no `sellSpotLot`/receivable is invoked.
- `scoreFarmRun` subtracts `donationStandingPoints` so a donation gains no NAV credit; the split is undisclosed (NB-03).
- FB-01 means the same neighbour can still be used as a cash sale outlet, collapsing the intended boundary.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- No cash/receivable from donation — yes. Inventory debit matched by transfer — yes. No second sale via donation — yes; but generic trade path open — FB-01.

## Findings raised here

- FB-01 (High), NB-03 (Low).
