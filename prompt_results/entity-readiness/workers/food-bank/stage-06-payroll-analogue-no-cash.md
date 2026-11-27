# Stage 6 — No cash, only standing

**Verdict: Fully functional (product branch).** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Product branch: inventory only | `src/farmbench/tools/registry/community.ts:1281-1317` | source-verified |
| Cash branch posts charity debit | `src/farmbench/tools/registry/community.ts:1346-1352` | source-verified |
| NAV neutralisation | `src/farmbench/engine/scoring.ts:399-422` | source-verified |

## Complete trace

- Product donation reduces inventory quantity/value, writes a receipt and standing, creates NO ledger entry and NO receivable.
- Cash donation is an expense (`charity`), not revenue.
- `scoreFarmRun` subtracts donated points above neutral, so a gift books no NAV credit.

## §3 specific checks

- No cash or receivable minted by a product donation.
- Inventory debit is matched by a genuine transfer record.
- Cash gifts are an expense, not a sale.

## Findings raised here

- FB-02 (Medium)
