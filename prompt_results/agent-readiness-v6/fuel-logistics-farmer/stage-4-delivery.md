# Stage 4: Delivery — fuel-logistics farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — prepaid posting, morning delivery, lot creation and duplicate protection exist; cash is set outside the ledger authority.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Next-morning scheduling | `nextMorning` `machinery-logistics.ts:905-908`; horizon guard `deliveryOutsideHorizon` `:979-989` | source-verified | pass |
| Prepaid posting | `postLedgerEntry` prepaid debit/cash credit `:920-932` | source-verified | pass |
| Morning delivery + lot | `deliverDueFuel` `machinery-system.ts:844-890`, morning-only `:846`, due filter `:848-854` | source-verified | pass |
| Duplicate protection | existing lot id check `:868-873` removes scheduled item without re-posting | source-verified | pass |
| Cash authority | `orderYardFuel` sets `finance.cashCents = state.finance.cashCents - costCents` `:937-940` instead of `accountBalanceCents(ledger,'cash')` | source-verified | **gap (F3)** |

## Complete trace
- **Night/Morning caller**: `createMachinerySystem` `machinery-system.ts:217`, `deliverDueFuel(next)` `:227`, registered `systems.ts:200`.
- **Ledger/NAV**: inventory debit/prepaid credit at delivery; `prepaid_expenses` NAV bucket in `scoring.ts:586,618`.
