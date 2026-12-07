# Surface - advice and consultation replies

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `manage_consultation` status/apply_advice/cancel; `get_observation` advice topics. |
| Reachable | Yes | `tools/registry/consultation.ts:139-329`; `tools/registry/info-advice.ts:272`. |
| Executed | Not re-probed | Runtime not re-probed. |
| Effective | Yes | `apply_advice` requires a `consultationId` and goes through `applyNutritionistAdvice` (`consultation.ts:240-255`). |
| Observable/recoverable | Yes | Responses expose `adviceApplied`, `deliverable`, `conflictOfInterest`, `secondOpinion` (`:225-236`). |
| Settled/durable | Yes | The applied change is persisted on state; the reply itself is advisory. |
| Repeatable/economical | Yes | 24/6 yearly budget and per-consult fees. |

## Trace

- Tool/schema: `manage_consultation`, `get_observation` (advice/price).
- Registration/availability: `consultationToolEntries`, `infoAdviceToolEntries`.
- Handler: `apply_advice` -> `applyNutritionistAdvice(state, consultationId)`.
- Engine mutation: bounded ration/mineral change with copper gating, only via the persisted advice record.
- Scheduler/Night caller: advice delivery advances at Night (`advanceAdviceNight`).
- Persisted state/invariants: delivered signals are bounded and expire; price requests snapshot request-day truth.
- Observation/alert: replies are advisory and "never publish hidden farm truth" (`consultation.ts:139`); price signals are capped at 100 bps for `sell_spot` (`market-advice.ts`, `ADVICE_SALE_PRICE_CAP_BPS`).
- Ledger/NAV: consult fees are ledger postings; a price signal can shift a sale quote inside the cap.
- Source symbol: `src/farmbench/tools/registry/consultation.ts`, `src/farmbench/engine/market-advice.ts#adviceSaleDecision`.
- Evidence class: source-verified.

## Result

Pass. A reply string cannot itself set a tool argument or skip a gate: it is delivered as an observation, and applying it requires a server-owned consultation record that resolves to a bounded, priced change. `sell_spot` ignores caller `priceCents` (prompt template line 148) and only a fresh persisted price signal moves the quote inside the published cap.
