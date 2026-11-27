# Stage 6 — Reputation and standing (crop insurance) — pass by design

Verdict: **pass (not applicable by design)** — the insurance adjuster is explicitly standing-neutral; there is no caller-supplied reputation path into premiums or indemnities. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `INSURANCE_ADJUSTER_SERVICE.standingNeutral = true` | source-verified | `insurance-engine.ts:36-53` | pass |
| `COUNTERPARTY`, `reputation*Multiplier`, `recordDefaultReputation` exist | source-verified | `reputation.ts:18,75,81,93,209` | pass |
| No caller score/premium multiplier in insurance tools | source-verified | `insurance.ts#enroll_insurance` (`ignoredArgs`) | pass |
| `recordDefaultReputation` on a denied insurance claim | source-verified | not called (standing-neutral by design) | pass (documented) |

## Full trace

- **Public tool/action + schema:** `get_insurance_status` reports `adjusterService` with `standingNeutral: true` and `expectedTools`.
- **Registration/availability:** read tool phase `*`.
- **Handler:** `observe.ts#get_insurance_status:1118-1180`.
- **Engine mutation:** none.
- **Scheduler/Night:** none reputation-linked.
- **Persisted state/invariants:** reputation state separate from insurance state.
- **Observation/alert:** status discloses the standing-neutral decision.
- **Ledger/NAV:** premiums/indemnities derive only from catalog APH/price/coverage.
- **Fix refs:** F-13 noted as cross-cutting (credit terms only); no insurance-specific fix.
