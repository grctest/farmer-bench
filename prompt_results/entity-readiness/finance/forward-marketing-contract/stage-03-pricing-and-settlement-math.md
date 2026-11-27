# Stage 3 — Pricing and settlement math (forward contract)

Verdict: **partial** — settlement math is live and bounded, but the two symbols cited by the prompt are defined in different engine files than stated. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `contractSettlementCents` exists with live caller | source-verified | `engine/specialty-contracts.ts:168`; `tools/registry/markets-specialty.ts:1177` | pass (file drift F-07) |
| `CONTRACT_FALLBACK_FACTOR = 0.8` exists with live callers | source-verified | `engine/timing-curves.ts:1013`; `crop-completion.ts:1510`, `harvest.ts` | pass (file drift F-07) |
| Cited as `market-sale-paths.ts#...` | source-verified | both symbols have 0 hits in `market-sale-paths.ts` | **fail (F-07)** |
| `settleDueForwardContracts` settles open/relieved contracts | source-verified | `marketing-contracts.ts:944-1010` | pass |
| Default haircut remembered via `recordDefaultReputation` | source-verified | `marketing-contracts.ts:941,1281` | pass |

## Full trace

- **Public tool/action + schema:** `sign_marketing_contract`, `price_hta`, `roll_forward_contract`, `cancel_forward_contract`, `get_contract_settlement`.
- **Registration/availability:** single registrations in `markets.ts`/`advanced-systems.ts`/`quotes.ts`.
- **Handler:** `marketing-contracts.ts#signForwardContract`, `#settleDueForwardContracts`, `#settleDueCollections`; `specialty-contracts.ts#contractSettlementCents`.
- **Engine mutation:** contract status `settled`/`pending_payment`/`defaulted`, receivable, buyer default marker.
- **Scheduler/Night:** `market-system.ts#createMarketSystem` calls `settleDueForwardContracts` (import at `:46`).
- **Persisted state/invariants:** `state.market.contracts`, `programsState` default markers; invariant hub enforces status rules.
- **Observation/alert:** `get_contract_settlement` reads settlement lines.
- **Ledger/NAV:** cash/accounts-receivable/other-income postings; default haircut priced by `BUYER_DEFAULT_HAIRCUT_PCT`.
- **Fix refs:** F-07.
