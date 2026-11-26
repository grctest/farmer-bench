# Stage 2 — Opening and eligibility (forward contract)

Verdict: **pass** — `sign_marketing_contract` clamps caller floors/basis to published bands, records a unique contract and rejects non-destructively. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `sign_marketing_contract` single entry, M/A/E | source-verified | `tools/registry/markets.ts:338` | pass |
| Caller floor/basis clamped, ignored args reported | source-verified | `marketing-contracts.ts#signForwardContract`, `calibrated-finance.ts#FORWARD_TERM_BANDS` (lat.md/marketing-channels.md:23) | pass |
| State-derived offer price | source-verified | `marketing-contracts.ts#forwardOfferPriceCents` | pass |
| Unique contract id / dates persisted | source-verified | `markets.ts:133-164`; `uniqueId` usage in market tools | pass |
| Rejected opening posts nothing | source-verified | validation arms return unchanged state | pass |

## Full trace

- **Public tool/action + schema:** `sign_marketing_contract`; generated schema includes `contractId`, `buyer`, `quantity`, `priceCentsPerUnit` and aliases via `TOOL_ARG_ALIASES`.
- **Registration/availability:** one entry; no availability predicate; dry-run wrapped for markets domain.
- **Handler:** `tools/registry/markets.ts#signMarketingContractTool`, `engine/marketing-contracts.ts#signForwardContract`.
- **Engine mutation:** `state.market.contracts` append; no cash at signing.
- **Scheduler/Night:** delivery/settlement in `settleDueForwardContracts`.
- **Persisted state/invariants:** contract status/quantity invariants enforced by invariant hub.
- **Observation/alert:** `get_contract_terms` discloses terms after signing.
- **Ledger/NAV:** cash/receivable posted only on settlement.
- **Fix refs:** F-01 (schema parity for contract args).
