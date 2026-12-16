# Stage 1 - Score authority

Verdict: **Fully functional**.

Goal: `counterpartyReputationMultipliers` derives every multiplier from persisted events, not a caller label.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Engine | `counterpartyReputationMultipliers` (`src/farmbench/engine/reputation.ts:180`) returns price/terms from `reputationPriceMultiplier` (`:103`) and `reputationTermsMultiplier` (`:109`) | source-verified |
| Score source | persisted `state.reputation.counterparties[key].score`, default `DEFAULT_REPUTATION_SCORE` 50, bounded by `REPUTATION_MIN_SCORE`/`REPUTATION_MAX_SCORE` | source-verified |
| Bands | `reputationBand` with `REPUTATION_TRUSTED_MIN_SCORE` 85 (`:90,95`) |
| Regulatory blend | `regulatorComplianceFactor` (`src/farmbench/engine/buyer-standing.ts:118`) folds compliance into every priced buyer at `REGULATOR_COMPLIANCE_WEIGHT` 0.25 (`:203-206`) |
| Consumers | `buyer-standing.ts:158`; `consultation.ts:1653,1665,1679`; elevator terms; supplier fees | source-verified |
| Caller authority | tools never supply a score, band or multiplier; `buyer-standing.ts` header states callers never supply one | source-verified |

## Gate results

- Exposed: pass - standing read through `get_reputation`, `get_market_standing` and desk views.
- Reachable: pass - scores move from recorded sales, defaults, complaints.
- Executed: pass - one persisted record per counterparty.
- Effective: pass - multipliers are computed, not stored.
- Observable: pass - band + multiplier readouts, plus `regulatorStandingView` (`reputation.ts:492`) published at `observe-views.ts:6034`.
- Settled/durable: pass - persistence round-trip pinned by `invariants-standing-reload.ts`.
- Repeatable: pass.

No findings at this stage.
