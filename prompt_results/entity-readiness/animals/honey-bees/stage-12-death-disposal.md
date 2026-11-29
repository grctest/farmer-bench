# Stage 12 — Death, disposal and disease failure (honey bees, rerun3)

Verified current: dead colonies are removed from `effectiveHives`, disposal/replacement cost money, and ledger/invariants reject receivables for dead/breached colonies; rollback path exists. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Mortality removes capacity | `bees.ts#effectiveHives`, `updateColony` | source-verified | pass |
| Disposal/replacement cost | `bees.ts` establish/replace handlers | source-verified | pass |
| Ledger/invariant rejection | `assertApiaryContracts`, `assertStateInvariants` | source-verified | pass |
| Rollback after death | contract/honey lot attempts fail before posting | source-verified | pass |

## Full trace

- **Tool/action:** `manage_bees action:establish/replace`, contract/harvest attempts.
- **Handler:** dead colony id filtered from effective hives; no receivable minted.
- **Night:** varroa peak/queenlessness/winter/starvation/spray deaths persist.

## Findings / now-fixed

- No current finding at this stage.
