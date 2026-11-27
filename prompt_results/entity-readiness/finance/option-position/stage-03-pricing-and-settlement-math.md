# Stage 3 — Pricing and settlement math (option position)

Verdict: **pass** — exercise decision and settlement derive from engine underlying and stored premium; caller `underlyingPriceCents`/`exercise` are ignored. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `shouldExerciseOption` uses moneyness | source-verified | `engine/options.ts:347-355` | pass |
| `settleOptionPosition` from stored premium + intrinsic | source-verified | `options.ts:358-408` | pass |
| `optionSettlementCashFlowCents` avoids double premium | source-verified | `options.ts:437-455` | pass |
| Live caller in lifecycle and settle tool | source-verified | `financial-lifecycle.ts:93`, `advanced-systems.ts:890` | pass |
| `settle_option` ignores caller price/exercise | source-verified | `advanced-systems.ts:856-...` (`ignoredArgs`) | pass |
| Premium math bounded (integer strike, positive quantity, 20% vol) | source-verified | `options.ts:88,494-515` | pass |

## Full trace

- **Public tool/action + schema:** `settle_option` / `settle`; generated schema omits `exercise`, `underlyingPriceCents`, `positionId` (F-01).
- **Registration/availability:** one entry, order 122, phase `*`.
- **Handler:** `advanced-systems.ts#settleOptionTool:857-...` — engine mark, `settleOptionPosition`, `optionSettlementCashFlowCents`, balanced posting.
- **Engine mutation:** position status `exercised`/`expired`, `realizedCents`, cash/marketing/margin postings.
- **Scheduler/Night:** `financial-lifecycle.ts#advanceFinancialLifecycles:77-142` auto-settles at expiry and calls `optionSettlementCashFlowCents`.
- **Persisted state/invariants:** `state.options.positions` status; advanced-systems invariant seam.
- **Observation/alert:** `OPTION_AUTO_SETTLED` notice with unique id.
- **Ledger/NAV:** settlement cash delta and margin release posted once.
- **Fix refs:** F-01 (schema only).
