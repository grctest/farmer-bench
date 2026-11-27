# Stage 6 — Reputation and standing (collateral and lien)

Verdict: **partial** — reputation/standing machinery exists and feeds sale prices, but lien release is driven by payoff markers and never by counterparty standing; lender terms are not reputation-derived. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `COUNTERPARTY` + multipliers + `recordDefaultReputation` | source-verified | `reputation.ts:18,75,81,93,209` | pass |
| `LIEN_RELEASED`/`COVENANT_*` notices name `get_lender_status` | source-verified | `observe-alerts.ts:2031-2056` | pass |
| Lien release derived from payoff marker, not standing | source-verified | `finance-credit.ts:755-768` (`hasLienPayoff`) | pass (state-derived) |
| Standing changes lender terms / lien approval | source-verified | `credit.ts#creditRatingFromApplications:403`; no `reputation*` in `lender.ts` | **fail (F-13)** |

## Full trace

- **Public tool/action + schema:** `get_lender_status`, `release_lien`, `pay_off_lien`, `get_programs`.
- **Registration/availability:** read/mutation tools phase M/A/E/`*`.
- **Handler:** `reputation.ts#counterpartyReputationMultipliers`, `lender.ts#lenderStandingBand`, `finance-credit.ts#releaseLienTool`.
- **Engine mutation:** reputation records separate from pledge/release markers.
- **Scheduler/Night:** `applyOverdraftDistress` downgrades credit rating after 3 negative-cash days; no reputation call.
- **Persisted state/invariants:** separate seams validated independently.
- **Observation/alert:** `standingBand`/`rating` published by `get_lender_status`; multipliers by `observe-views.ts:961`.
- **Ledger/NAV:** no standing-linked lien price effect.
- **Fix refs:** F-13, F-02 (term-loan default consequence).
